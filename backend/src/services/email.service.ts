import nodemailer from 'nodemailer';
import { User } from '@prisma/client';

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

  // Production configuration — credentials must come from the environment.
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_SECURE } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
    throw new Error(
      'SMTP is not configured. Set SMTP_HOST, SMTP_USER, and SMTP_PASS in the environment.'
    );
  }

  return nodemailer.createTransport({
    host: SMTP_HOST,
    port: parseInt(SMTP_PORT || '587'),
    secure: SMTP_SECURE === 'true',
    auth: {
      user: SMTP_USER,
      pass: SMTP_PASS,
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

export const sendVerificationEmail = async (email: string, token: string, userId: string) => {
  const verifyUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/verify-email?token=${token}&userId=${userId}`;

  const subject = 'Verify your GameNation email';
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2>Welcome to GameNation!</h2>
      <p>Confirm your email address to unlock submitting achievements, voting, and nominations.</p>
      <p>This link expires in 24 hours.</p>
      <div style="margin: 25px 0;">
        <a href="${verifyUrl}"
           style="background-color: #4F46E5; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; font-weight: bold;">
          Verify Email
        </a>
      </div>
      <p>Or copy and paste this link into your browser:</p>
      <p style="word-break: break-all;">${verifyUrl}</p>
      <p>If you didn't create a GameNation account, you can ignore this email.</p>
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

/**
 * Sends a welcome email to a new user
 * @param user The user object containing name and email
 * @param tempPassword Optional temporary password if account was created by admin
 */
export const sendWelcomeEmail = async (user: Pick<User, 'email' | 'fullName' | 'username'>, tempPassword?: string) => {
  const subject = '🎉 Welcome to GameNation!';
  
  // Create a personalized welcome message
  const welcomeMessage = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #333;">
      <div style="background-color: #4F46E5; padding: 20px; text-align: center; border-radius: 8px 8px 0 0;">
        <h1 style="color: white; margin: 0;">Welcome to GameNation!</h1>
      </div>
      
      <div style="padding: 20px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 8px 8px;">
        <p>Hi ${user.fullName || user.username},</p>
        
        <p>Thank you for joining GameNation! We're excited to have you on board.</p>
        
        <p>Your account details:</p>
        <ul>
          <li><strong>Username:</strong> ${user.username}</li>
          <li><strong>Email:</strong> ${user.email}</li>
          ${tempPassword ? `<li><strong>Temporary Password:</strong> ${tempPassword}</li>` : ''}
        </ul>
        
        ${tempPassword ? `
        <div style="background-color: #FEF3C7; padding: 12px; border-radius: 4px; margin: 16px 0;">
          <p style="margin: 0;">
            <strong>Important:</strong> Please change your password after logging in for the first time.
          </p>
        </div>
        ` : ''}
        
        <div style="text-align: center; margin: 24px 0;">
          <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}/login" 
             style="background-color: #4F46E5; color: white; padding: 12px 24px; 
                    text-decoration: none; border-radius: 4px; font-weight: bold;">
            Get Started
          </a>
        </div>
        
        <p>If you have any questions, feel free to reply to this email or contact our support team.</p>
        
        <p>Happy gaming!<br>The GameNation Team</p>
        
        <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 20px 0;">
        
        <p style="color: #6B7280; font-size: 12px; margin: 0;">
          This is an automated message. Please do not reply directly to this email.
        </p>
      </div>
    </div>
  `;

  return sendEmail({
    to: user.email,
    subject,
    html: welcomeMessage
  });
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
