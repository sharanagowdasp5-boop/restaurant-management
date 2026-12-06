import nodemailer from 'nodemailer';
import { config } from '../config.js';
import { AppError } from '../utils/errors.js';

let transporter;

function getTransporter() {
  const requiredSettings = ['SMTP_HOST', 'SMTP_USER', 'SMTP_PASSWORD'];
  const missingSettings = requiredSettings.filter((setting) => !process.env[setting]);
  if (missingSettings.length) {
    throw new AppError(
      `Email delivery is not configured. Set ${missingSettings.join(', ')} in backend/.env.`,
      503,
      { expose: true },
    );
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

export function assertEmailDeliveryConfigured() {
  getTransporter();
}

async function sendActionEmail({ email, subject, action, link, expiry }) {
  try {
    await getTransporter().sendMail({
      from: config.mailFrom,
      to: email,
      subject,
      text: `${action}\n\nContinue securely here: ${link}\n\nThis link expires in ${expiry}. If you did not request this, you can ignore this email.`,
    });
  } catch (cause) {
    if (cause instanceof AppError) throw cause;
    throw new AppError('Email delivery failed. Check the SMTP provider settings.', 502, {
      expose: true,
      cause,
    });
  }
}

function actionLink(path, token) {
  const link = new URL(path, `${config.clientOrigin}/`);
  link.hash = new URLSearchParams({ token }).toString();
  return link.toString();
}

export function sendPasswordResetEmail(email, token) {
  return sendActionEmail({
    email,
    subject: 'Reset your DineFlow password',
    action: 'Use this secure link to choose a new password.',
    link: actionLink('/reset-password', token),
    expiry: '30 minutes',
  });
}

export function sendInvitationEmail(email, token, role) {
  const administrator = role === 'administrator';
  return sendActionEmail({
    email,
    subject: administrator ? 'Your DineFlow administrator invitation' : 'Your DineFlow staff invitation',
    action: 'Use this secure invitation link to set a password and accept your account invitation.',
    link: actionLink('/staff-invite', token),
    expiry: '72 hours',
  });
}
