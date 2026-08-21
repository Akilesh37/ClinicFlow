import { prisma } from '@/lib/prisma';
import crypto from 'crypto';
import { deleteCalendarEvent } from '@/lib/calendar/google-calendar';

export interface LeaveConflictSummary {
  leaveId: string;
  doctorId: string;
  doctorName: string;
  startDate: string;
  endDate: string;
  affectedAppointmentsCount: number;
  affectedPatients: Array<{
    appointmentId: string;
    appointmentNumber: string;
    patientName: string;
    patientEmail: string;
    date: string;
    time: string;
    priorityToken: string;
  }>;
}

/**
 * Doctor Leave Conflict Resolution Engine
 * Handles transactional leave approval, automatic cascading cancellations,
 * priority reschedule token generation, and multi-channel patient notification dispatch.
 */
export async function applyDoctorLeave(input: {
  doctorId: string; // DoctorProfile.id
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  reason: string;
}): Promise<LeaveConflictSummary> {
  const doctor = await prisma.doctorProfile.findUnique({
    where: { id: input.doctorId },
    include: { user: true },
  });

  if (!doctor) {
    throw new Error('Doctor profile not found.');
  }

  // 1. Transactional Leave Execution
  const summary = await prisma.$transaction(async (tx) => {
    // Find all slots in date range for this doctor
    const slotsInRange = await tx.slot.findMany({
      where: {
        doctorId: input.doctorId,
        date: {
          gte: input.startDate,
          lte: input.endDate,
        },
      },
      include: {
        appointment: {
          include: {
            patient: true,
          },
        },
      },
    });

    const affectedAppointments = slotsInRange
      .filter((s) => s.appointment && ['CONFIRMED', 'PENDING'].includes(s.appointment.status))
      .map((s) => s.appointment!);

    const affectedPatientsList: LeaveConflictSummary['affectedPatients'] = [];

    // Process each affected appointment
    for (const apt of affectedAppointments) {
      const priorityToken = `RESCHED-${crypto.randomBytes(8).toString('hex').toUpperCase()}`;

      await tx.appointment.update({
        where: { id: apt.id },
        data: {
          status: 'CANCELLED_DUE_TO_LEAVE',
          cancellationReason: `Doctor Leave: ${input.reason}`,
          priorityRescheduleToken: priorityToken,
        },
      });

      // Queue patient cancellation & reschedule notification
      await tx.notificationLog.create({
        data: {
          recipientEmail: apt.patient.email,
          recipientName: apt.patient.name,
          recipientType: 'PATIENT',
          notificationType: 'LEAVE_CANCELLATION',
          status: 'QUEUED',
          payload: JSON.stringify({
            appointmentNumber: apt.appointmentNumber,
            doctorName: doctor.user.name,
            specialization: doctor.specialization,
            date: apt.date,
            time: apt.startTime,
            reason: input.reason,
            priorityToken,
            rescheduleUrl: `${process.env.APP_URL || 'http://localhost:3000'}/patient/reschedule?token=${priorityToken}`,
          }),
        },
      });

      affectedPatientsList.push({
        appointmentId: apt.id,
        appointmentNumber: apt.appointmentNumber,
        patientName: apt.patient.name,
        patientEmail: apt.patient.email,
        date: apt.date,
        time: apt.startTime,
        priorityToken,
      });
    }

    // Block all slots in range
    await tx.slot.updateMany({
      where: {
        doctorId: input.doctorId,
        date: {
          gte: input.startDate,
          lte: input.endDate,
        },
      },
      data: {
        status: 'BLOCKED',
        heldByUserId: null,
        heldUntil: null,
      },
    });

    // Create Leave Record
    const leaveRecord = await tx.doctorLeave.create({
      data: {
        doctorId: input.doctorId,
        startDate: input.startDate,
        endDate: input.endDate,
        reason: input.reason,
        status: 'APPROVED',
        affectedAppointmentsCount: affectedAppointments.length,
      },
    });

    // Queue Doctor Leave Notification
    await tx.notificationLog.create({
      data: {
        recipientEmail: doctor.user.email,
        recipientName: doctor.user.name,
        recipientType: 'DOCTOR',
        notificationType: 'LEAVE_CANCELLATION',
        status: 'QUEUED',
        payload: JSON.stringify({
          doctorName: doctor.user.name,
          startDate: input.startDate,
          endDate: input.endDate,
          reason: input.reason,
          affectedCount: affectedAppointments.length,
        }),
      },
    });

    return {
      leaveId: leaveRecord.id,
      doctorId: doctor.id,
      doctorName: doctor.user.name,
      startDate: input.startDate,
      endDate: input.endDate,
      affectedAppointmentsCount: affectedAppointments.length,
      affectedPatients: affectedPatientsList,
      affectedAppointmentsRaw: affectedAppointments,
    };
  });

  // 2. Best-effort side effect: Clean up Google Calendar events asynchronously
  for (const apt of summary.affectedAppointmentsRaw) {
    if (apt.googleCalendarEventId) {
      deleteCalendarEvent(apt.googleCalendarEventId).catch((err) =>
        console.warn(`[Calendar] Could not delete event for cancelled appointment ${apt.id}:`, err)
      );
    }
  }

  return {
    leaveId: summary.leaveId,
    doctorId: summary.doctorId,
    doctorName: summary.doctorName,
    startDate: summary.startDate,
    endDate: summary.endDate,
    affectedAppointmentsCount: summary.affectedAppointmentsCount,
    affectedPatients: summary.affectedPatients,
  };
}
