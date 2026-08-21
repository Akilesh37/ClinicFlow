export function getBaseEmailLayout(content: string, title = 'ClinicFlow Healthcare'): string {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; margin: 0; padding: 0; background-color: #f8fafc; color: #1e293b; }
    .wrapper { max-width: 600px; margin: 24px auto; background: #ffffff; border-radius: 12px; overflow: hidden; border: 1px solid #e2e8f0; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05); }
    .header { background: linear-gradient(135deg, #0f766e 0%, #0d9488 100%); padding: 32px 24px; text-align: center; color: #ffffff; }
    .header h1 { margin: 0; font-size: 24px; font-weight: 700; letter-spacing: -0.5px; }
    .header p { margin: 6px 0 0; font-size: 14px; opacity: 0.9; }
    .body { padding: 32px 24px; }
    .card { background-color: #f1f5f9; border-radius: 8px; padding: 20px; margin: 20px 0; border-left: 4px solid #0d9488; }
    .card-title { font-size: 14px; font-weight: 600; text-transform: uppercase; color: #64748b; margin-bottom: 8px; }
    .btn { display: inline-block; background-color: #0d9488; color: #ffffff !important; font-weight: 600; font-size: 15px; padding: 12px 28px; border-radius: 8px; text-decoration: none; margin: 16px 0; }
    .btn-alert { background-color: #dc2626; }
    .footer { background-color: #f8fafc; padding: 20px 24px; text-align: center; font-size: 12px; color: #64748b; border-top: 1px solid #e2e8f0; }
  </style>
</head>
<body>
  <div class="wrapper">
    <div class="header">
      <h1>ClinicFlow Medical Center</h1>
      <p>Intelligent Healthcare & Follow-up Platform</p>
    </div>
    <div class="body">
      ${content}
    </div>
    <div class="footer">
      <p>This is an automated healthcare notification from ClinicFlow. If you have any medical emergencies, please dial 911 immediately.</p>
      <p>&copy; 2026 ClinicFlow Healthcare Platform. All rights reserved.</p>
    </div>
  </div>
</body>
</html>
  `;
}

export function renderBookingConfirmationEmail(data: {
  patientName: string;
  doctorName: string;
  specialization: string;
  date: string;
  time: string;
  appointmentNumber: string;
  calendarUrl: string;
}): string {
  return getBaseEmailLayout(`
    <h2 style="color: #0f766e; margin-top: 0;">Appointment Confirmed!</h2>
    <p>Dear <strong>${data.patientName}</strong>,</p>
    <p>Your healthcare appointment has been successfully scheduled. Our medical team is prepared for your visit.</p>
    
    <div class="card">
      <div class="card-title">Appointment Details</div>
      <p style="margin: 4px 0;"><strong>Appointment #:</strong> ${data.appointmentNumber}</p>
      <p style="margin: 4px 0;"><strong>Attending Physician:</strong> ${data.doctorName} (${data.specialization})</p>
      <p style="margin: 4px 0;"><strong>Date:</strong> ${data.date}</p>
      <p style="margin: 4px 0;"><strong>Time:</strong> ${data.time}</p>
      <p style="margin: 4px 0;"><strong>Location:</strong> ClinicFlow Medical Center & Telehealth Room</p>
    </div>

    <p>Please arrive 10 minutes prior to your scheduled time. Your pre-visit symptom analysis has been attached to your electronic chart for the doctor.</p>

    <div style="text-align: center;">
      <a href="${data.calendarUrl}" class="btn" target="_blank">Add to Google Calendar</a>
    </div>
  `, 'Appointment Confirmation - ClinicFlow');
}

export function renderLeaveCancellationEmail(data: {
  patientName: string;
  doctorName: string;
  specialization: string;
  date: string;
  time: string;
  reason: string;
  rescheduleUrl: string;
}): string {
  return getBaseEmailLayout(`
    <h2 style="color: #b91c1c; margin-top: 0;">Important: Appointment Reschedule Required</h2>
    <p>Dear <strong>${data.patientName}</strong>,</p>
    <p>We regret to inform you that <strong>${data.doctorName}</strong> is unexpectedly on leave on <strong>${data.date}</strong> (Reason: <em>${data.reason}</em>).</p>
    
    <div class="card" style="border-left-color: #ef4444; background-color: #fef2f2;">
      <div class="card-title" style="color: #991b1b;">Cancelled Appointment</div>
      <p style="margin: 4px 0;"><strong>Physician:</strong> ${data.doctorName} (${data.specialization})</p>
      <p style="margin: 4px 0;"><strong>Original Slot:</strong> ${data.date} at ${data.time}</p>
    </div>

    <p>To minimize your inconvenience, we have issued a <strong>Priority VIP Reschedule Pass</strong> for your account. You can immediately choose any available alternative slot with priority clearance:</p>

    <div style="text-align: center;">
      <a href="${data.rescheduleUrl}" class="btn btn-alert" target="_blank">Reschedule Appointment Now</a>
    </div>

    <p style="font-size: 13px; color: #64748b;">If you require urgent medical care today, please contact our emergency triage desk or visit the nearest clinic.</p>
  `, 'Urgent: Appointment Reschedule Required - ClinicFlow');
}

export function renderMedicationReminderEmail(data: {
  patientName: string;
  medicines: Array<{ name: string; dosage: string; frequency: string; timing: string }>;
  scheduledSlot: string;
}): string {
  const listItems = data.medicines
    .map(
      (m) =>
        `<li style="margin-bottom: 8px;"><strong>${m.name} (${m.dosage})</strong> - ${m.frequency} <em>(${m.timing})</em></li>`
    )
    .join('');

  return getBaseEmailLayout(`
    <h2 style="color: #0f766e; margin-top: 0;">${data.scheduledSlot} Medication Reminder</h2>
    <p>Dear <strong>${data.patientName}</strong>,</p>
    <p>This is your scheduled reminder to take your prescribed doses on time for optimal recovery:</p>
    
    <div class="card">
      <div class="card-title">Medications for ${data.scheduledSlot}</div>
      <ul style="padding-left: 20px; margin: 8px 0;">
        ${listItems}
      </ul>
    </div>

    <p>Remember to stay hydrated and follow the dietary instructions provided on your prescription.</p>
  `, 'Medication Reminder - ClinicFlow');
}
