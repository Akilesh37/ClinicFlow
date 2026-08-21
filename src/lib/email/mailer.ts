import nodemailer from 'nodemailer';

const host = process.env.SMTP_HOST || 'smtp.gmail.com';
const port = parseInt(process.env.SMTP_PORT || '587', 10);
const user = process.env.SMTP_USER || '';
const pass = (process.env.SMTP_PASS || '').replace(/\s+/g, '');
const from = process.env.SMTP_FROM || 'ClinicFlow Healthcare <akileshsenthilkumar030705@gmail.com>';

let transporter: nodemailer.Transporter | null = null;

function getTransporter() {
  if (transporter) return transporter;

  if (user && pass) {
    transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: { user, pass },
    });
  } else {
    // Ethereal / Console development simulator
    transporter = nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      auth: {
        user: 'ethereal.user@ethereal.email',
        pass: 'ethereal_password',
      },
    });
  }

  return transporter;
}

export interface SendEmailOptions {
  to: string;
  subject: string;
  html: string;
}

/**
 * Send email notification with automatic fallback logging
 */
export async function sendEmail(options: SendEmailOptions): Promise<{ success: boolean; messageId?: string; error?: string }> {
  try {
    if (!user || !pass) {
      console.log('---------------------------------------------------------');
      console.log(`[EMAIL SIMULATOR] To: ${options.to}`);
      console.log(`[EMAIL SIMULATOR] Subject: ${options.subject}`);
      console.log(`[EMAIL SIMULATOR] Body length: ${options.html.length} chars`);
      console.log('---------------------------------------------------------');
      return { success: true, messageId: `mock-email-${Date.now()}` };
    }

    const t = getTransporter();
    const info = await t.sendMail({
      from,
      to: options.to,
      subject: options.subject,
      html: options.html,
    });

    return { success: true, messageId: info.messageId };
  } catch (error: any) {
    console.error(`[Email Delivery Failure to ${options.to}]:`, error);
    return { success: false, error: error.message || 'Unknown SMTP error' };
  }
}
