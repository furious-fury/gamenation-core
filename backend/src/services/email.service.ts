import nodemailer from 'nodemailer';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Create a test account if in development
const createTestAccount = async () => {
  if (process.env.NODE_ENV === 'test') return null;
  
  try {
    const testAccount = await nodemailer.createTestAccount();
    return testAccount;
  } catch (error) {
    console.error('Failed to create test account:', error);
    return null;
  }
};

// Create reusable transporter object using the default SMTP transport
const createTransporter = async () => {
  // In development, use ethereal.email for testing
  if (process.env.NODE_ENV === 'development') {
    const testAccount = await createTestAccount();
    
    if (testAccount) {
      return nodemailer.createTransport({
        host: testAccount.smtp.host,
        port: testAccount.smtp.port,
        secure: testAccount.smtp.secure,
        auth: {
          user: testAccount.user,
          pass: testAccount.pass,
        },
      });
    }
  }

  // Production/fallback configuration
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.ethereal.email',
    port: parseInt(process.env.SMTP_PORT || '587'),
    secure: process.env.SMTP_SECURE === 'true',
    auth: {
      user: process.env.SMTP_USER || 'user',
      pass: process.env.SMTP_PASS || 'pass',
    },
  });
};

export const sendPasswordResetEmail = async (email: string, token: string, userId: string) => {
  const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/reset-password?token=${token}&userId=${userId}`;
  
  const subject = 'Password Reset Request';
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2>Password Reset Request</h2>
      <p>You requested a password reset for your GameNation account.</p>
      <p>Click the button below to reset your password. This link will expire in 1 hour.</p>
      <div style="margin: 25px 0;">
        <a href="${resetUrl}" 
           style="background-color: #4CAF50; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; font-weight: bold;">
          Reset Password
        </a>
      </div>
      <p>Or copy and paste this link into your browser:</p>
      <p style="word-break: break-all;">${resetUrl}</p>
      <p>If you didn't request this, please ignore this email and your password will remain unchanged.</p>
      <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
      <p style="color: #777; font-size: 12px;">
        This is an automated message, please do not reply directly to this email.
      </p>
    </div>
  `;

  return sendEmail({ to: email, subject, html });
};

type EmailOptions = {
  to: string;
  subject: string;
  html: string;
};

export const sendEmail = async ({ to, subject, html }: EmailOptions) => {
  try {
    const transporter = await createTransporter();
    const info = await transporter.sendMail({
      from: `"GameNation" <${process.env.EMAIL_FROM || 'noreply@gamenation.com'}>`,
      to,
      subject,
      html,
    });

    console.log('Message sent: %s', info.messageId);
    
    // Preview only available when sending through an Ethereal account
    if (process.env.NODE_ENV !== 'production') {
      console.log('Preview URL: %s', nodemailer.getTestMessageUrl(info));
    }

    return info;
  } catch (error) {
    console.error('Failed to send email:', error);
    throw new Error('Failed to send email');
  }
};

export const sendAccountDeletionEmail = async (email: string, reason: string) => {
  const subject = 'Your GameNation Account Has Been Deleted';
  const html = `
    <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #e74c3c;">Account Deletion Notice</h2>
      <p>Dear User,</p>
      <p>We regret to inform you that your GameNation account has been deleted by an administrator.</p>
      ${reason ? `<p><strong>Reason:</strong> ${reason}</p>` : ''}
      <p>If you believe this was done in error, please contact our support team immediately.</p>
      <p>Best regards,<br>The GameNation Team</p>
      <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
      <p style="font-size: 12px; color: #777;">
        This is an automated message. Please do not reply to this email.
      </p>
    </div>
  `;

  return sendEmail({ to: email, subject, html });
};
