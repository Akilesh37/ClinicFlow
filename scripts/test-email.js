const nodemailer = require('nodemailer');
const fs = require('fs');
const path = require('path');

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

async function testLiveEmail() {
  console.log('📧 Testing live Gmail SMTP connection with:');
  console.log('Host:', env.SMTP_HOST);
  console.log('User:', env.SMTP_USER);

  const transporter = nodemailer.createTransport({
    host: env.SMTP_HOST || 'smtp.gmail.com',
    port: Number(env.SMTP_PORT) || 587,
    secure: false,
    auth: {
      user: env.SMTP_USER,
      pass: env.SMTP_PASS?.replace(/\s+/g, ''), // Strip spaces from app password
    },
  });

  try {
    const verified = await transporter.verify();
    console.log('✅ SMTP Connection verified successfully!');

    const info = await transporter.sendMail({
      from: env.SMTP_FROM,
      to: env.SMTP_USER,
      subject: 'ClinicFlow Live Email Test: SMTP Connected Successfully! 🎉',
      html: `
        <div style="font-family: sans-serif; max-width: 600px; margin: auto; padding: 24px; border: 1px solid #0d9488; border-radius: 16px; background-color: #f0fdfa;">
          <h2 style="color: #0f766e;">ClinicFlow Healthcare Manager</h2>
          <p style="font-size: 16px; color: #134e4a;"><strong>Hello Akilesh!</strong></p>
          <p style="font-size: 14px; color: #334155;">Your live Gmail SMTP integration is working 100%!</p>
          <p style="font-size: 14px; color: #334155;">All future appointment booking confirmations, doctor leave notifications, and medication reminders will land directly in your inbox.</p>
          <div style="margin-top: 20px; padding: 12px; background-color: #ffffff; border-radius: 8px; border: 1px solid #99f6e4;">
            <p style="margin: 0; font-size: 12px; color: #0f766e;">Status: <strong>Active & Verified</strong> &bull; Timestamp: ${new Date().toLocaleString()}</p>
          </div>
        </div>
      `,
    });

    console.log('🚀 Test email sent successfully! Message ID:', info.messageId);
  } catch (err) {
    console.error('❌ SMTP Error:', err);
  }
}

testLiveEmail();
