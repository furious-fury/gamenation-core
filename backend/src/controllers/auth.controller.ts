import { Request, Response, NextFunction } from "express";
import bcrypt from "bcrypt";
import { prisma } from "../lib/prisma";
import { registerSchema, loginSchema, refreshTokenSchema } from '../validators/auth.validator';
import { AuthRequest } from "../@types/AuthRequest";
import { 
  generateAccessToken, 
  generateRefreshToken, 
  verifyRefreshToken, 
  revokeRefreshToken,
  revokeAllUserRefreshTokens 
} from "../utils/tokens";
import { forgotPasswordSchema, resetPasswordSchema, verifyEmailSchema, resendVerificationSchema } from '../validators/auth.validator';
import { createPasswordResetToken, validatePasswordResetToken, markTokenAsUsed } from '../utils/passwordReset';
import { createEmailVerificationToken, verifyEmailToken, markEmailVerificationTokenUsed } from '../utils/emailVerification';
import { addToBlacklist } from '../utils/tokenBlacklist';
import { sendPasswordResetEmail, sendVerificationEmail } from '../services/email.service';

export const register = async (req: Request, res: Response): Promise<void> => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json(parsed.error.format());
    return;
  }

  const { email, password, username, fullName } = parsed.data;

  // Check for existing email
  const existingEmail = await prisma.user.findUnique({ where: { email } });
  if (existingEmail) {
    res.status(409).json({ message: "Email already exists" });
    return;
  }

  // Check for existing username
  const existingUsername = await prisma.user.findUnique({ where: { username } });
  if (existingUsername) {
    res.status(409).json({ message: "Username already exists" });
    return;
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  
  try {
    const user = await prisma.user.create({
      data: {
        email,
        username,
        fullName,
        password: hashedPassword,
        role: 'PLAYER' as const,
      },
    });

    // Create a verification token and send the verification email
    // (fire-and-forget so signup isn't blocked by email delivery).
    createEmailVerificationToken(user.id)
      .then(({ token }) => sendVerificationEmail(user.email, token, user.id))
      .catch(error => {
        console.error('Failed to send verification email:', error);
      });

    const accessToken = generateAccessToken(user);
    const refreshToken = await generateRefreshToken(user.id);
    
    res.status(201).json({ 
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        role: user.role,
        fullName: user.fullName
      },
      expiresIn: 3600 // 1 hour in seconds
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ message: 'Registration failed' });
  }
};

export const login = async (req: Request, res: Response): Promise<void> => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json(parsed.error.format());
    return;
  }

  const { email, password } = parsed.data;

  try {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      res.status(401).json({ message: "Invalid credentials" });
      return;
    }

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      res.status(401).json({ message: "Invalid credentials" });
      return;
    }

    const accessToken = generateAccessToken(user);
    const refreshToken = await generateRefreshToken(user.id);

    res.json({ 
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        role: user.role,
        fullName: user.fullName
      },
      expiresIn: 3600 // 1 hour in seconds
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Login failed' });
  }
};

export const getMe = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user?.id },
      include: {
        socials: true,
        achievements: {
          include: {
            category: true,
            votes: true
          }
        },
        votes: true,
        events: true,
        softAchievements: true,
        SoftNomination: true,
        SoftVote: true,
        PlayerStat: true
      }
    });

    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    // Remove password from the response
    const { password, ...userWithoutPassword } = user;
    res.json(userWithoutPassword);
  } catch (error) {
    next(error);
  }
};

export const logout = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    // Revoke the refresh token supplied in the body. The Authorization header
    // carries the short-lived *access* JWT, not the DB-backed refresh token, so
    // revoking the header value never matched anything (and threw).
    const parsed = refreshTokenSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ message: 'Refresh token is required' });
      return;
    }

    await revokeRefreshToken(parsed.data.refreshToken);

    res.status(200).json({ message: 'Successfully logged out' });
  } catch (error) {
    next(error);
  }
};

export const refreshToken = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const parsed = refreshTokenSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json(parsed.error.format());
      return;
    }

    const { refreshToken } = parsed.data;
    const user = await verifyRefreshToken(refreshToken);

    if (!user) {
      res.status(401).json({ message: 'Invalid or expired refresh token' });
      return;
    }

    // Generate new access token
    const accessToken = generateAccessToken(user);
    
    res.json({
      accessToken,
      expiresIn: 3600, // 1 hour in seconds
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        role: user.role,
        fullName: user.fullName
      }
    });
  } catch (error) {
    next(error);
  }
};

export const logoutAll = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authenticated' });
      return;
    }

    await revokeAllUserRefreshTokens(req.user.id);
    res.json({ message: 'Logged out of all devices' });
  } catch (error) {
    next(error);
  }
};

export const logoutWithBlacklist = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user?.id;
    
    if (!userId) {
      res.status(401).json({ message: 'Not authenticated' });
      return;
    }

    // Blacklist the current access token until its natural expiry. Using
    // addToBlacklist derives expiresAt from the token's `exp` claim (~1h) instead
    // of a hardcoded 7-day window, so the blacklist table doesn't accumulate
    // entries that outlive the tokens they cover.
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      await addToBlacklist(token, 'User initiated logout');
    }

    // Revoke all refresh tokens for this user
    await revokeAllUserRefreshTokens(userId);
    
    res.status(200).json({ message: 'Logged out successfully' });
  } catch (error) {
    next(error);
  }
};

export const forgotPassword = async (req: Request, res: Response, next: NextFunction) => {
  try {
    // Validate request body
    const parsed = forgotPasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ message: 'Invalid email address' });
      return;
    }

    const { email } = parsed.data;

    // Find user by email (case-insensitive search)
    const user = await prisma.user.findFirst({
      where: { 
        email: { equals: email, mode: 'insensitive' } 
      },
    });

    // For security, we don't reveal if the email exists or not
    if (user) {
      // Generate a password reset token
      const { token } = await createPasswordResetToken(user.id);
      
      // Send password reset email
      await sendPasswordResetEmail(user.email, token, user.id);
    }

    // Always return success to prevent user enumeration
    res.status(200).json({
      message: 'If an account with that email exists, a password reset link has been sent',
    });
  } catch (error) {
    console.error('Forgot password error:', error);
    next(error);
  }
};

export const resetPassword = async (req: Request, res: Response, next: NextFunction) => {
  try {
    // Validate request body
    const parsed = resetPasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ 
        message: 'Invalid request data',
        errors: parsed.error.format() 
      });
      return;
    }

    const { token, password } = parsed.data;

    // Verify the token
    const user = await validatePasswordResetToken(token);
    if (!user) {
      res.status(400).json({ message: 'Invalid or expired token' });
      return;
    }

    // Hash the new password
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    // Update the user's password
    await prisma.user.update({
      where: { id: user.id },
      data: { password: hashedPassword },
    });

    // Mark the token as used
    await markTokenAsUsed(token);

    // Revoke all refresh tokens for this user (security measure)
    await revokeAllUserRefreshTokens(user.id);

    res.status(200).json({ message: 'Password reset successful' });
  } catch (error) {
    console.error('Reset password error:', error);
    next(error);
  }
};

export const verifyEmail = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const parsed = verifyEmailSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ message: 'A verification token is required' });
      return;
    }

    const user = await verifyEmailToken(parsed.data.token);
    if (!user) {
      res.status(400).json({ message: 'Invalid or expired verification token' });
      return;
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { emailVerified: true },
    });
    await markEmailVerificationTokenUsed(parsed.data.token);

    res.status(200).json({ message: 'Email verified successfully' });
  } catch (error) {
    next(error);
  }
};

export const resendVerification = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const parsed = resendVerificationSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ message: 'A valid email address is required' });
      return;
    }

    const user = await prisma.user.findFirst({
      where: { email: { equals: parsed.data.email, mode: 'insensitive' } },
    });

    // Only send for an existing, still-unverified account. Always return the
    // same response so the endpoint can't be used to probe for accounts.
    if (user && !user.emailVerified) {
      const { token } = await createEmailVerificationToken(user.id);
      await sendVerificationEmail(user.email, token, user.id);
    }

    res.status(200).json({
      message: 'If an unverified account with that email exists, a verification link has been sent',
    });
  } catch (error) {
    next(error);
  }
};
