import nodemailer from 'nodemailer';

import { AppError } from '../middleware/error.middleware.js';

function getTransporter() {
  const user = process.env.SMTP_USER || process.env.EMAIL_USER;
  const pass = process.env.SMTP_PASS || process.env.EMAIL_APP_PASSWORD;
  const host = process.env.SMTP_HOST || (user && pass ? 'smtp.gmail.com' : '');
  const port = Number(process.env.SMTP_PORT || 587);

  if (!host || !user || !pass) {
    throw new AppError('Email delivery is not configured.', 503, 'EMAIL_NOT_CONFIGURED');
  }

  return nodemailer.createTransport({
    host,
    port,
    secure: String(process.env.SMTP_SECURE).toLowerCase() === 'true',
    auth: { user, pass }
  });
}

function escapeHtml(value) {
  return value.replace(/[&<>'"]/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    "'": '&#39;',
    '"': '&quot;'
  }[character]));
}

export async function sendPasswordResetEmail({ email, name, token }) {
  const frontendUrl = (process.env.FRONTEND_URL || process.env.CLIENT_URL || 'http://localhost:3000').replace(/\/$/, '');
  const resetUrl = `${frontendUrl}/reset-password?token=${encodeURIComponent(token)}`;
  const safeName = escapeHtml(name || 'there');
  const from = process.env.SMTP_FROM || process.env.SMTP_USER || process.env.EMAIL_USER;

  await getTransporter().sendMail({
    from,
    to: email,
    subject: 'Reset your EduBot password',
    text: `Hi ${name || 'there'},\n\nReset your EduBot password here: ${resetUrl}\n\nThis link expires in one hour and can be used once.`,
    html: `<p>Hi ${safeName},</p><p>Reset your EduBot password using the link below:</p><p><a href="${resetUrl}">Reset my password</a></p><p>This link expires in one hour and can be used once.</p>`
  });
}

