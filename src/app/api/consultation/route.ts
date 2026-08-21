import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/auth';
import { generatePostVisitSummary } from '@/lib/llm/gemini';
import { sendEmail } from '@/lib/email/mailer';
import { getBaseEmailLayout } from '@/lib/email/templates';

// POST /api/consultation - Doctor submits notes & prescription
export async function POST(req: NextRequest) {
  try {
    const session = await getSessionUser();
    if (!session || (session.role !== 'DOCTOR' && session.role !== 'ADMIN')) {
      return NextResponse.json({ error: 'Unauthorized: Doctor role required.' }, { status: 403 });
    }

    const body = await req.json();
    const {
      appointmentId,
      vitals,
      examinationNotes,
      clinicalDiagnosis,
      prescriptionItems = [],
      lifestyleAdvice,
      followUpDate,
      followUpInstructions,
    } = body;

    if (!appointmentId || !clinicalDiagnosis || !examinationNotes) {
      return NextResponse.json({ error: 'appointmentId, clinicalDiagnosis, and examinationNotes are required.' }, { status: 400 });
    }

    const appointment = await prisma.appointment.findUnique({
      where: { id: appointmentId },
      include: {
        patient: true,
        doctor: { include: { doctorProfile: true } },
      },
    });

    if (!appointment) {
      return NextResponse.json({ error: 'Appointment not found.' }, { status: 404 });
    }

    const doctorProfileId = appointment.doctor.doctorProfile?.id;
    if (!doctorProfileId) {
      return NextResponse.json({ error: 'Doctor profile missing.' }, { status: 400 });
    }

    // 1. Create Consultation Note & Prescription & complete appointment
    const result = await prisma.$transaction(async (tx) => {
      // Upsert Consultation Note
      const note = await tx.consultationNote.upsert({
        where: { appointmentId },
        create: {
          appointmentId,
          doctorId: doctorProfileId,
          vitals: vitals ? JSON.stringify(vitals) : null,
          examinationNotes,
          clinicalDiagnosis,
          followUpDate,
          followUpInstructions,
        },
        update: {
          vitals: vitals ? JSON.stringify(vitals) : null,
          examinationNotes,
          clinicalDiagnosis,
          followUpDate,
          followUpInstructions,
        },
      });

      // Upsert Prescription
      await tx.prescription.upsert({
        where: { consultationNoteId: note.id },
        create: {
          consultationNoteId: note.id,
          items: JSON.stringify(prescriptionItems),
          lifestyleAdvice,
        },
        update: {
          items: JSON.stringify(prescriptionItems),
          lifestyleAdvice,
        },
      });

      // Mark appointment as COMPLETED
      await tx.appointment.update({
        where: { id: appointmentId },
        data: { status: 'COMPLETED' },
      });

      return note;
    });

    // 2. Generate AI Post-Visit Summary (patient-friendly translation & simplified schedule)
    let postVisitSummaryData;
    try {
      postVisitSummaryData = await generatePostVisitSummary({
        clinicalDiagnosis,
        examinationNotes,
        prescriptionItems,
        followUpDate,
        followUpInstructions,
      });

      await prisma.postVisitSummary.upsert({
        where: { appointmentId },
        create: {
          appointmentId,
          patientFriendlySummary: postVisitSummaryData.patientFriendlySummary,
          simplifiedPrescription: JSON.stringify(postVisitSummaryData.simplifiedPrescription),
          keyPrecautions: JSON.stringify(postVisitSummaryData.keyPrecautions),
          whenToSeekEmergency: JSON.stringify(postVisitSummaryData.whenToSeekEmergency),
          followUpInstructions: postVisitSummaryData.followUpInstructions,
          generatedBy: postVisitSummaryData.generatedBy,
        },
        update: {
          patientFriendlySummary: postVisitSummaryData.patientFriendlySummary,
          simplifiedPrescription: JSON.stringify(postVisitSummaryData.simplifiedPrescription),
          keyPrecautions: JSON.stringify(postVisitSummaryData.keyPrecautions),
          whenToSeekEmergency: JSON.stringify(postVisitSummaryData.whenToSeekEmergency),
          followUpInstructions: postVisitSummaryData.followUpInstructions,
          generatedBy: postVisitSummaryData.generatedBy,
        },
      });
    } catch (llmErr) {
      console.error('[AI Post-Visit Summary Error]:', llmErr);
    }

    // 3. Generate Daily Medication Dose Logs for the Patient
    try {
      const today = new Date();
      // Remove old pending doses for this appointment
      await prisma.medicationDoseLog.deleteMany({
        where: { appointmentId, status: 'PENDING' },
      });

      for (const item of prescriptionItems) {
        const days = Math.min(Number(item.durationDays || 5), 14); // generate up to 14 days
        const freq = item.frequency || '1-0-1';

        for (let d = 0; d < days; d++) {
          const dateObj = new Date(today);
          dateObj.setDate(today.getDate() + d);
          const dateStr = dateObj.toISOString().split('T')[0];

          // Determine slots based on frequency
          const scheduledSlots: { slot: string; time: string }[] = [];
          if (freq === '1-0-0' || freq === 'Daily Morning' || freq === 'Once daily') {
            scheduledSlots.push({ slot: 'MORNING', time: '08:00' });
          } else if (freq === '0-1-0' || freq === 'Afternoon') {
            scheduledSlots.push({ slot: 'AFTERNOON', time: '13:00' });
          } else if (freq === '0-0-1' || freq === 'Night' || freq === 'Bedtime') {
            scheduledSlots.push({ slot: 'NIGHT', time: '21:00' });
          } else if (freq === '1-0-1' || freq === 'Twice daily') {
            scheduledSlots.push({ slot: 'MORNING', time: '08:00' });
            scheduledSlots.push({ slot: 'NIGHT', time: '21:00' });
          } else if (freq === '1-1-1' || freq === 'Three times daily') {
            scheduledSlots.push({ slot: 'MORNING', time: '08:00' });
            scheduledSlots.push({ slot: 'AFTERNOON', time: '13:00' });
            scheduledSlots.push({ slot: 'NIGHT', time: '21:00' });
          } else {
            scheduledSlots.push({ slot: 'MORNING', time: '08:00' });
          }

          for (const s of scheduledSlots) {
            await prisma.medicationDoseLog.create({
              data: {
                appointmentId,
                patientId: appointment.patientId,
                medicineName: item.medicineName,
                dosage: item.dosage,
                frequency: freq,
                scheduledSlot: s.slot,
                scheduledTime: s.time,
                date: dateStr,
                status: 'PENDING',
              },
            });
          }
        }
      }
    } catch (doseErr) {
      console.error('[Medication Dose Gen Error]:', doseErr);
    }

    // 4. Send Post-Visit Care Plan Email
    sendEmail({
      to: appointment.patient.email,
      subject: `Your Post-Visit Summary & Care Plan: Dr. ${appointment.doctor.name}`,
      html: getBaseEmailLayout(`
        <h2 style="color: #0f766e;">Your Post-Visit Care Plan is Ready</h2>
        <p>Dear ${appointment.patient.name},</p>
        <p>Thank you for visiting Dr. ${appointment.doctor.name}. Your personalized recovery plan and digital prescription have been created.</p>
        <div style="background-color: #f0fdfa; border-left: 4px solid #0d9488; padding: 16px; border-radius: 8px; margin: 16px 0;">
          <h4 style="margin: 0 0 8px; color: #0f766e;">Doctor Summary</h4>
          <p style="margin: 0;">${postVisitSummaryData?.patientFriendlySummary || 'Please review your medications and follow-up care in your patient portal.'}</p>
        </div>
      `),
    }).catch((e) => console.error('Email send failed:', e));

    return NextResponse.json({
      message: 'Consultation notes submitted and patient-friendly care plan generated.',
      consultationNote: result,
      postVisitSummary: postVisitSummaryData,
    });
  } catch (error: any) {
    console.error('Consultation Submit Error:', error);
    return NextResponse.json({ error: error.message || 'Failed to submit consultation notes.' }, { status: 500 });
  }
}
