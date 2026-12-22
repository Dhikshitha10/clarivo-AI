import nodemailer from 'nodemailer';
import env from '../config/env.js';

let transporter = null;

const getTransporter = () => {
  if (transporter) return transporter;

  if (!env.smtp.host || !env.smtp.user || !env.smtp.pass) {
    return null;
  }

  transporter = nodemailer.createTransport({
    host: env.smtp.host,
    port: env.smtp.port,
    secure: env.smtp.secure,
    auth: {
      user: env.smtp.user,
      pass: env.smtp.pass,
    },
  });

  return transporter;
};

/**
 * Sends a password reset email with a time-limited token link.
 */
export const sendPasswordResetEmail = async ({ to, fullName, resetUrl }) => {
  const mailer = getTransporter();

  const subject = 'CLARIVO — Password Reset Request';
  const html = `
    <div style="background:#08060D;color:#F5F1FA;padding:32px;font-family:Arial,sans-serif;border-radius:12px;">
      <h2 style="color:#00D9FF;margin:0 0 12px;">CLARIVO</h2>
      <p style="color:#A49AAF;font-size:13px;margin:0 0 20px;">Trust through Transparency</p>
      <p>Hello ${fullName || 'User'},</p>
      <p>We received a request to reset your password. Use the button below to choose a new password. This link expires in ${env.resetTokenTtlMinutes} minutes.</p>
      <p style="margin:24px 0;">
        <a href="${resetUrl}" style="background:#7024C9;color:#F5F1FA;padding:12px 22px;text-decoration:none;border-radius:8px;font-weight:bold;">
          Reset Password
        </a>
      </p>
      <p style="color:#A49AAF;font-size:12px;">If you did not request a password reset, you can safely ignore this email.</p>
    </div>
  `;

  if (!mailer) {
    console.warn(
      `[EmailService] SMTP credentials not configured. Password reset email for ${to} was not dispatched externally.`
    );
    return { delivered: false, reason: 'smtp_not_configured' };
  }

  await mailer.sendMail({
    from: env.smtp.from,
    to,
    subject,
    html,
  });

  return { delivered: true };
};
