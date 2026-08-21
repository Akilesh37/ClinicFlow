import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/auth';
import { updateCalendarEvent, deleteCalendarEvent } from '@/lib/calendar/google-calendar';
import { sendEmail } from '@/lib/email/mailer';
import { getBaseEmailLayout } from '@/lib/email/templates';

// GET /api/appointments/[id]
export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const appointment = await prisma.appointment.findUnique({
      where: { id: params.id },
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
        medicationLogs: {
          orderBy: { scheduledTime: 'asc' },
        },
      },
    });

    if (!appointment) {
      return NextResponse.json({ error: 'Appointment not found.' }, { status: 404 });
    }

    // Access control
    if (session.role === 'PATIENT' && appointment.patientId !== session.userId) {
      return NextResponse.json({ error: 'Forbidden.' }, { status: 403 });
    }
    if (session.role === 'DOCTOR' && appointment.doctorId !== session.userId) {
      return NextResponse.json({ error: 'Forbidden.' }, { status: 403 });
    }

    return NextResponse.json({ appointment });
  } catch (error: any) {
    return NextResponse.json({ error: 'Failed to fetch appointment.' }, { status: 500 });
  }
}

// PUT /api/appointments/[id] - Reschedule
export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const body = await req.json();
    const { newSlotId, reason = 'Patient requested reschedule' } = body;

    if (!newSlotId) {
      return NextResponse.json({ error: 'newSlotId is required to reschedule.' }, { status: 400 });
    }

    // Transactional reschedule
    const updatedAppointment = await prisma.$transaction(async (tx) => {
      const apt = await tx.appointment.findUnique({
        where: { id: params.id },
        include: { slot: true, patient: true, doctor: { include: { doctorProfile: true } } },
      });

      if (!apt) {
        throw new Error('Appointment not found.');
      }

      if (session.role === 'PATIENT' && apt.patientId !== session.userId) {
        throw new Error('Forbidden.');
      }

      const newSlot = await tx.slot.findUnique({
        where: { id: newSlotId },
      });

      if (!newSlot) {
        throw new Error('Selected new slot does not exist.');
      }

      if (newSlot.status === 'BOOKED' || newSlot.status === 'BLOCKED') {
        throw new Error('Selected slot is no longer available. Please select another slot.');
      }

      // Free previous slot
      await tx.slot.update({
        where: { id: apt.slotId },
        data: {
          status: 'AVAILABLE',
          heldByUserId: null,
          heldUntil: null,
        },
      });

      // Claim new slot
      await tx.slot.update({
        where: { id: newSlotId },
        data: {
          status: 'BOOKED',
          heldByUserId: apt.patientId,
          heldUntil: null,
          version: { increment: 1 },
        },
      });

      // Update appointment
      const updated = await tx.appointment.update({
        where: { id: apt.id },
        data: {
          slotId: newSlot.id,
          date: newSlot.date,
          startTime: newSlot.startTime,
          endTime: newSlot.endTime,
          status: 'CONFIRMED',
          cancellationReason: null,
          priorityRescheduleToken: null,
        },
        include: {
          patient: true,
          doctor: { include: { doctorProfile: true } },
          slot: true,
        },
      });

      return updated;
    });

    // Sync with Google Calendar if eventId exists (async best-effort)
    if (updatedAppointment.googleCalendarEventId) {
      updateCalendarEvent(
        updatedAppointment.googleCalendarEventId,
        `${updatedAppointment.date}T${updatedAppointment.startTime}:00Z`,
        `${updatedAppointment.date}T${updatedAppointment.endTime}:00Z`,
        `[Rescheduled] Consultation: ${updatedAppointment.doctor.name}`
      ).catch((err) => console.warn('[Calendar Reschedule Error]:', err));
    }

    // Send confirmation email
    sendEmail({
      to: updatedAppointment.patient.email,
      subject: `Appointment Rescheduled: ${updatedAppointment.appointmentNumber}`,
      html: getBaseEmailLayout(`
        <h2 style="color: #0f766e;">Appointment Rescheduled Successfully</h2>
        <p>Dear ${updatedAppointment.patient.name},</p>
        <p>Your appointment has been rescheduled to <strong>${updatedAppointment.date} at ${updatedAppointment.startTime}</strong> with ${updatedAppointment.doctor.name}.</p>
      `),
    }).catch((e) => console.error('Email error:', e));

    return NextResponse.json({
      message: 'Appointment rescheduled successfully.',
      appointment: updatedAppointment,
    });
  } catch (error: any) {
    console.error('Reschedule Error:', error);
    return NextResponse.json({ error: error.message || 'Failed to reschedule appointment.' }, { status: 400 });
  }
}

// DELETE /api/appointments/[id] - Cancel
export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const { reason = 'Cancelled by user' } = body;

    const cancelledAppointment = await prisma.$transaction(async (tx) => {
      const apt = await tx.appointment.findUnique({
        where: { id: params.id },
        include: { patient: true, doctor: true },
      });

      if (!apt) {
        throw new Error('Appointment not found.');
      }

      if (session.role === 'PATIENT' && apt.patientId !== session.userId) {
        throw new Error('Forbidden.');
      }

      // Free slot
      await tx.slot.update({
        where: { id: apt.slotId },
        data: {
          status: 'AVAILABLE',
          heldByUserId: null,
          heldUntil: null,
        },
      });

      const updated = await tx.appointment.update({
        where: { id: apt.id },
        data: {
          status: 'CANCELLED',
          cancellationReason: reason,
        },
        include: {
          patient: true,
          doctor: true,
        },
      });

      return updated;
    });

    // Delete Google Calendar Event (async best-effort)
    if (cancelledAppointment.googleCalendarEventId) {
      deleteCalendarEvent(cancelledAppointment.googleCalendarEventId).catch((err) =>
        console.warn('[Calendar Delete Error]:', err)
      );
    }

    // Send Cancellation Email
    sendEmail({
      to: cancelledAppointment.patient.email,
      subject: `Appointment Cancelled: ${cancelledAppointment.appointmentNumber}`,
      html: getBaseEmailLayout(`
        <h2 style="color: #b91c1c;">Appointment Cancelled</h2>
        <p>Dear ${cancelledAppointment.patient.name},</p>
        <p>Your appointment #${cancelledAppointment.appointmentNumber} with ${cancelledAppointment.doctor.name} scheduled for ${cancelledAppointment.date} at ${cancelledAppointment.startTime} has been cancelled.</p>
        <p>Reason: ${reason}</p>
      `),
    }).catch((e) => console.error('Email error:', e));

    return NextResponse.json({
      message: 'Appointment cancelled successfully.',
      appointment: cancelledAppointment,
    });
  } catch (error: any) {
    console.error('Cancellation Error:', error);
    return NextResponse.json({ error: error.message || 'Failed to cancel appointment.' }, { status: 400 });
  }
}
