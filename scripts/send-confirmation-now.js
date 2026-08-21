const { PrismaClient } = require('@prisma/client');
const nodemailer = require('nodemailer');
const fs = require('fs');
const path = require('path');

const prisma = new PrismaClient();

// Read .env directly
const envPath = path.resolve(__dirname, '..', '.env');
const envContent = fs.readFileSync(envPath, 'utf8');
const env = {};
envContent.split('\n').forEach(line => {
  const [key, ...vals] = line.split('=');
  if (key && vals.length) {
    env[key.trim()] = vals.join('=').replace(/^["']|["']$/g, '').trim();
  }
});

async function setPatientAndSend() {
  const patientEmail = 'akileshsenthilkumar@gmail.com';
  const systemSenderEmail = env.SMTP_USER; // akileshsenthilkumar030705@gmail.com

  console.log(`System Sender (From): ${systemSenderEmail}`);
  console.log(`Patient Recipient (To): ${patientEmail}`);

  // 1. Set Patient email in DB to akileshsenthilkumar@gmail.com
  await prisma.user.updateMany({
    where: { name: 'Akilesh' },
    data: { email: patientEmail },
  });

  // 2. Fetch latest appointment for Akilesh
  const latestApt = await prisma.appointment.findFirst({
    where: { patient: { name: 'Akilesh' } },
    orderBy: { createdAt: 'desc' },
    include: { patient: true, doctor: { include: { doctorProfile: true } } },
  });

  if (!latestApt) {
    console.error('No appointment found for Akilesh');
    return;
  }

  // 3. Dispatch Live Email FROM systemSenderEmail TO patientEmail
  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: systemSenderEmail,
      pass: env.SMTP_PASS?.replace(/\s+/g, ''),
    },
  });

  const emailHtml = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 24px; border: 1px solid #0d9488; border-radius: 16px; background-color: #f0fdfa;">
      <div style="background-color: #0f766e; color: #ffffff; padding: 18px; border-radius: 12px; text-align: center;">
        <h2 style="margin: 0; font-size: 20px;">ClinicFlow Medical Center</h2>
        <p style="margin: 4px 0 0; font-size: 12px; opacity: 0.9;">Appointment Booking Confirmation</p>
      </div>

      <div style="padding: 20px 8px; color: #1e293b;">
        <p style="font-size: 16px; margin: 0 0 12px;">Dear <strong>Akilesh</strong>,</p>
        <p style="font-size: 14px; margin: 0 0 16px; color: #475569;">
          Your healthcare consultation has been confirmed. Our medical team is prepared for your visit.
        </p>

        <div style="background-color: #ffffff; border: 1px solid #ccfbf1; border-radius: 12px; padding: 16px; margin-bottom: 20px;">
          <h3 style="margin: 0 0 12px; font-size: 14px; color: #0f766e; text-transform: uppercase;">Appointment Details</h3>
          <p style="margin: 6px 0; font-size: 13px;"><strong>Appointment #:</strong> <span style="font-family: monospace; color: #0d9488;">${latestApt.appointmentNumber}</span></p>
          <p style="margin: 6px 0; font-size: 13px;"><strong>Attending Physician:</strong> ${latestApt.doctor.name} (${latestApt.doctor.doctorProfile?.specialization || 'Healthcare Specialist'})</p>
          <p style="margin: 6px 0; font-size: 13px;"><strong>Date:</strong> ${latestApt.date}</p>
          <p style="margin: 6px 0; font-size: 13px;"><strong>Time:</strong> ${latestApt.startTime} - ${latestApt.endTime}</p>
        </div>

        <div style="text-align: center; margin: 24px 0;">
          <a href="https://calendar.google.com" style="background-color: #0d9488; color: #ffffff; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: bold; font-size: 14px; display: inline-block;">
            📅 Add to Google Calendar
          </a>
        </div>

        <p style="font-size: 12px; color: #64748b; margin-top: 24px; border-top: 1px solid #e2e8f0; padding-top: 12px;">
          Sent by ClinicFlow Healthcare Platform (${systemSenderEmail}).
        </p>
      </div>
    </div>
  `;

  const info = await transporter.sendMail({
    from: `"ClinicFlow Healthcare" <${systemSenderEmail}>`,
    to: patientEmail,
    subject: `Appointment Confirmed: ${latestApt.appointmentNumber} with ${latestApt.doctor.name}`,
    html: emailHtml,
  });

  console.log(`🚀 Confirmation email for ${latestApt.appointmentNumber} sent from ${systemSenderEmail} to ${patientEmail}! Message ID:`, info.messageId);

  await prisma.$disconnect();
}

setPatientAndSend();
