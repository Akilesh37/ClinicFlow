import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/auth';
import { generatePreVisitSummary } from '@/lib/llm/gemini';
import { createCalendarEvent } from '@/lib/calendar/google-calendar';
import { generateGoogleCalendarUrl, generateIcsFile } from '@/lib/calendar/ics-generator';
import { sendEmail } from '@/lib/email/mailer';
import { renderBookingConfirmationEmail } from '@/lib/email/templates';
import crypto from 'crypto';

export const dynamic = 'force-dynamic';

// GET /api/appointments
export async function GET(req: NextRequest) {
  try {
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const date = searchParams.get('date');
    const status = searchParams.get('status');

    const whereClause: any = {};

    if (session.role === 'PATIENT') {
      whereClause.patientId = session.userId;
    } else if (session.role === 'DOCTOR') {
      whereClause.doctorId = session.userId;
    }

    if (date) {
      whereClause.date = date;
    }

    if (status) {
      whereClause.status = status;
    }

    const appointments = await prisma.appointment.findMany({
      where: whereClause,
      include: {
        patient: {
          include: { patientProfile: true },
        },
        doctor: {
          include: { doctorProfile: true },
        },
        slot: true,
        symptomReport: true,
        preVisitSummary: true,
        consultationNote: {
          include: { prescription: true },
        },
        postVisitSummary: true,
        medicationLogs: true,
      },
      orderBy: [{ date: 'desc' }, { startTime: 'asc' }],
    });

    return NextResponse.json({ appointments });
  } catch (error: any) {
    console.error('Appointments GET Error:', error);
    return NextResponse.json({ error: 'Failed to fetch appointments.' }, { status: 500 });
  }
}

// POST /api/appointments - Book new appointment
export async function POST(req: NextRequest) {
  try {
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json({ error: 'Please log in to book an appointment.' }, { status: 401 });
    }

    const body = await req.json();
    const { slotId, symptoms } = body;

    if (!slotId) {
      return NextResponse.json({ error: 'slotId is required.' }, { status: 400 });
    }

    if (!symptoms || !symptoms.chiefComplaint) {
      return NextResponse.json({ error: 'Please provide your symptoms and chief complaint.' }, { status: 400 });
    }

    const now = new Date();

    // 1. Transactional Slot Claim & Appointment Creation (Concurrency Safe)
    const result = await prisma.$transaction(async (tx) => {
      const slot = await tx.slot.findUnique({
        where: { id: slotId },
        include: {
          doctor: {
            include: { user: true },
          },
        },
      });

      if (!slot) {
        throw new Error('Selected slot does not exist.');
      }

      if (slot.status === 'BOOKED') {
        throw new Error('This slot is already booked. Please choose another slot.');
      }

      if (slot.status === 'BLOCKED') {
        throw new Error('This slot is unavailable due to doctor leave.');
      }

      if (slot.status === 'HELD' && slot.heldByUserId !== session.userId) {
        if (slot.heldUntil && slot.heldUntil > now) {
          throw new Error('This slot is currently held by another patient. Please try again or select another slot.');
        }
      }

      // Lock slot
      await tx.slot.update({
        where: { id: slotId },
        data: {
          status: 'BOOKED',
          heldByUserId: session.userId,
          heldUntil: null,
          version: { increment: 1 },
        },
      });

      const appointmentNumber = `APT-${new Date().getFullYear()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

      // Create Appointment
      const apt = await tx.appointment.create({
        data: {
          appointmentNumber,
          patientId: session.userId,
          doctorId: slot.doctor.userId,
          slotId: slot.id,
          date: slot.date,
          startTime: slot.startTime,
          endTime: slot.endTime,
          status: 'CONFIRMED',
          symptomReport: {
            create: {
              chiefComplaint: symptoms.chiefComplaint,
              duration: symptoms.duration || 'Not specified',
              painScale: Number(symptoms.painScale || 0),
              symptomsList: symptoms.symptomsList || symptoms.chiefComplaint,
              allergies: symptoms.allergies || null,
              currentMedications: symptoms.currentMedications || null,
              rawInput: JSON.stringify(symptoms),
            },
          },
        },
        include: {
          patient: true,
          doctor: {
            include: { doctorProfile: true },
          },
          symptomReport: true,
        },
      });

      return { appointment: apt, slot, doctor: slot.doctor };
    });

    const appointment = result.appointment;

    // 2. Generate AI Pre-Visit Triage Summary (with automatic graceful fallback)
    let preVisitSummaryData;
    try {
      preVisitSummaryData = await generatePreVisitSummary({
        chiefComplaint: symptoms.chiefComplaint,
        duration: symptoms.duration || 'Recent',
        painScale: Number(symptoms.painScale || 0),
        symptomsList: symptoms.symptomsList || symptoms.chiefComplaint,
        allergies: symptoms.allergies,
        currentMedications: symptoms.currentMedications,
      });

      await prisma.preVisitSummary.create({
        data: {
          appointmentId: appointment.id,
          urgencyLevel: preVisitSummaryData.urgencyLevel,
          chiefComplaintSummary: preVisitSummaryData.chiefComplaintSummary,
          triageRationale: preVisitSummaryData.triageRationale,
          suggestedDoctorQuestions: JSON.stringify(preVisitSummaryData.suggestedDoctorQuestions),
          redFlags: JSON.stringify(preVisitSummaryData.redFlags),
          generatedBy: preVisitSummaryData.generatedBy,
        },
      });
    } catch (llmErr) {
      console.error('[Booking AI Triage Error]:', llmErr);
    }

    // 3. Calendar Links & Google Calendar Sync
    const calendarOptions = {
      title: `Medical Consultation: ${appointment.doctor.name} (${appointment.doctor.doctorProfile?.specialization})`,
      description: `Appointment #${appointment.appointmentNumber}\nChief Complaint: ${symptoms.chiefComplaint}\nClinicFlow Healthcare Center`,
      location: 'ClinicFlow Medical Center & Telehealth Room',
      startDate: appointment.date,
      startTime: appointment.startTime,
      endDate: appointment.date,
      endTime: appointment.endTime,
      doctorName: appointment.doctor.name,
      patientName: appointment.patient.name,
    };

    const googleCalendarUrl = generateGoogleCalendarUrl(calendarOptions);
    const icsContent = generateIcsFile(calendarOptions);

    // Google Calendar API Sync (async best-effort)
    createCalendarEvent({
      summary: calendarOptions.title,
      description: calendarOptions.description,
      startTime: `${appointment.date}T${appointment.startTime}:00Z`,
      endTime: `${appointment.date}T${appointment.endTime}:00Z`,
      attendeeEmails: [appointment.patient.email, appointment.doctor.email],
    }).then(async (calResult) => {
      if (calResult.eventId) {
        await prisma.appointment.update({
          where: { id: appointment.id },
          data: { googleCalendarEventId: calResult.eventId },
        });
      }
    }).catch((err) => console.warn('[Calendar Sync Deferred]:', err));

    // 4. Send Confirmation Email & Queue Notification Log
    const emailHtml = renderBookingConfirmationEmail({
      patientName: appointment.patient.name,
      doctorName: appointment.doctor.name,
      specialization: appointment.doctor.doctorProfile?.specialization || 'Healthcare',
      date: appointment.date,
      time: appointment.startTime,
      appointmentNumber: appointment.appointmentNumber,
      calendarUrl: googleCalendarUrl,
    });

    sendEmail({
      to: appointment.patient.email,
      subject: `Appointment Confirmed: ${appointment.appointmentNumber} with ${appointment.doctor.name}`,
      html: emailHtml,
    }).catch((e) => console.error('Email send failed:', e));

    // Log notification
    await prisma.notificationLog.create({
      data: {
        recipientEmail: appointment.patient.email,
        recipientName: appointment.patient.name,
        recipientType: 'PATIENT',
        notificationType: 'BOOKING_CONFIRMATION',
        status: 'SENT',
        sentAt: new Date(),
        payload: JSON.stringify({
          appointmentNumber: appointment.appointmentNumber,
          doctorName: appointment.doctor.name,
          specialization: appointment.doctor.doctorProfile?.specialization,
          date: appointment.date,
          time: appointment.startTime,
          calendarUrl: googleCalendarUrl,
        }),
      },
    });

    return NextResponse.json({
      message: 'Appointment booked successfully.',
      appointment: {
        ...appointment,
        preVisitSummary: preVisitSummaryData,
        googleCalendarUrl,
        icsContent,
      },
    }, { status: 201 });
  } catch (error: any) {
    console.error('Booking Error:', error);
    return NextResponse.json({ error: error.message || 'Failed to book appointment.' }, { status: 409 });
  }
}
