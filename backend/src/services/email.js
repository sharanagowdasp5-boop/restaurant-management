import nodemailer from 'nodemailer';
import { config } from '../config.js';

let transporter;

function getTransporter() {
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASSWORD) {
    throw new Error('Email delivery is not configured. Set SMTP_HOST, SMTP_USER, and SMTP_PASSWORD.');
  }
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 587,
      secure: process.env.SMTP_SECURE === 'true',
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD },
    });
  }
  return transporter;
}

export async function sendOtpEmail(email, code, purpose) {
  const route = purpose === 'invite' ? '/staff-invite' : purpose === 'verify' ? '/verify-otp' : '/reset-password';
  const action = purpose === 'invite' ? 'set a password and accept your staff invitation' : purpose === 'verify' ? 'verify your account' : 'reset your password';
  const link = `${config.clientOrigin}${route}?email=${encodeURIComponent(email)}`;
  await getTransporter().sendMail({
    from: config.mailFrom,
    to: email,
    subject: purpose === 'verify' ? 'Verify your DineFlow account' : purpose === 'invite' ? 'Your DineFlow staff invitation' : 'Reset your DineFlow password',
    text: `Use this code to ${action}: ${code}\n\nContinue here: ${link}\n\nThe code expires in 10 minutes. If you did not request this, you can ignore this email.`,
  });
}
