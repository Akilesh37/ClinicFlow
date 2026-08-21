import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { sendEmail } from '@/lib/email/mailer';
import { getBaseEmailLayout } from '@/lib/email/templates';

// POST /api/appointments/reschedule-priority
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { token, newSlotId } = body;

    if (!token || !newSlotId) {
      return NextResponse.json({ error: 'Priority token and newSlotId are required.' }, { status: 400 });
    }

    const appointment = await prisma.appointment.findFirst({
      where: { priorityRescheduleToken: token },
      include: { patient: true, doctor: { include: { doctorProfile: true } } },
    });

    if (!appointment) {
      return NextResponse.json({ error: 'Invalid or expired priority reschedule token.' }, { status: 404 });
    }

    const newSlot = await prisma.slot.findUnique({
      where: { id: newSlotId },
    });

    if (!newSlot || newSlot.status === 'BOOKED' || newSlot.status === 'BLOCKED') {
      return NextResponse.json({ error: 'Selected slot is not available. Please pick another available time.' }, { status: 409 });
    }

    const updated = await prisma.$transaction(async (tx) => {
      // Claim new slot
      await tx.slot.update({
        where: { id: newSlotId },
        data: {
          status: 'BOOKED',
          heldByUserId: appointment.patientId,
          heldUntil: null,
          version: { increment: 1 },
        },
      });

      // Reactivate appointment
      return tx.appointment.update({
        where: { id: appointment.id },
        data: {
          slotId: newSlot.id,
          date: newSlot.date,
          startTime: newSlot.startTime,
          endTime: newSlot.endTime,
          status: 'CONFIRMED',
          priorityRescheduleToken: null,
          cancellationReason: null,
        },
        include: {
          patient: true,
          doctor: { include: { doctorProfile: true } },
          slot: true,
        },
      });
    });

    // Send confirmation email
    sendEmail({
      to: updated.patient.email,
      subject: `Priority Reschedule Confirmed: ${updated.appointmentNumber}`,
      html: getBaseEmailLayout(`
        <h2 style="color: #0f766e;">Priority Reschedule Confirmed!</h2>
        <p>Dear ${updated.patient.name},</p>
        <p>Your rescheduled appointment with ${updated.doctor.name} has been confirmed for <strong>${updated.date} at ${updated.startTime}</strong>.</p>
        <p>Thank you for your patience and flexibility.</p>
      `),
    }).catch((e) => console.error('Email error:', e));

    return NextResponse.json({
      message: 'Appointment successfully rescheduled with priority token.',
      appointment: updated,
    });
  } catch (error: any) {
    console.error('Priority Reschedule Error:', error);
    return NextResponse.json({ error: error.message || 'Failed to reschedule.' }, { status: 500 });
  }
}
