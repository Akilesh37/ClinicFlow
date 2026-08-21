import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import {
  renderBookingConfirmationEmail,
  renderLeaveCancellationEmail,
  renderMedicationReminderEmail,
  getBaseEmailLayout,
} from '@/lib/email/templates';

export const dynamic = 'force-dynamic';

// GET /api/notifications - Fetch generated emails for Virtual Inbox Preview
export async function GET(req: NextRequest) {
  try {
    const notifications = await prisma.notificationLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 30,
    });

    const enriched = notifications.map((n) => {
      let payload: any = {};
      try {
        payload = JSON.parse(n.payload || '{}');
      } catch (e) {}

      let renderedHtml = '';
      let subject = `Notification: ${n.notificationType}`;

      if (n.notificationType === 'BOOKING_CONFIRMATION') {
        subject = `Booking Confirmation - ${payload.appointmentNumber || 'ClinicFlow'}`;
        renderedHtml = renderBookingConfirmationEmail({
          patientName: n.recipientName || 'Patient',
          doctorName: payload.doctorName || 'Doctor',
          specialization: payload.specialization || 'Specialist',
          date: payload.date || 'Today',
          time: payload.time || '10:00',
          appointmentNumber: payload.appointmentNumber || 'APT-XXXX',
          calendarUrl: payload.calendarUrl || '#',
        });
      } else if (n.notificationType === 'LEAVE_CANCELLATION') {
        subject = 'Urgent: Appointment Reschedule Required - ClinicFlow';
        renderedHtml = renderLeaveCancellationEmail({
          patientName: n.recipientName || 'Patient',
          doctorName: payload.doctorName || 'Doctor',
          specialization: payload.specialization || 'Physician',
          date: payload.date || 'Today',
          time: payload.time || '09:00',
          reason: payload.reason || 'Doctor On Leave',
          rescheduleUrl: payload.rescheduleUrl || '#',
        });
      } else if (n.notificationType === 'MEDICATION_REMINDER') {
        subject = 'Scheduled Medication Reminder - ClinicFlow';
        renderedHtml = renderMedicationReminderEmail({
          patientName: n.recipientName || 'Patient',
          medicines: payload.medicines || [
            { name: 'Metformin XR', dosage: '500mg', frequency: '1-0-1', timing: 'Morning (08:00)' },
          ],
          scheduledSlot: payload.scheduledSlot || 'Today',
        });
      } else {
        renderedHtml = getBaseEmailLayout(`
          <h2 style="color: #0f766e;">Appointment Notification</h2>
          <p>Dear ${n.recipientName || 'User'},</p>
          <p>You have a healthcare update from ClinicFlow regarding your consultation.</p>
        `);
      }

      return {
        id: n.id,
        recipientEmail: n.recipientEmail,
        recipientName: n.recipientName,
        recipientType: n.recipientType,
        notificationType: n.notificationType,
        status: n.status,
        retryCount: n.retryCount,
        subject,
        renderedHtml,
        createdAt: n.createdAt,
      };
    });

    return NextResponse.json({ notifications: enriched });
  } catch (error: any) {
    return NextResponse.json({ error: 'Failed to fetch notification logs.' }, { status: 500 });
  }
}
