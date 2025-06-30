import { randomBytes } from 'crypto';
import { promisify } from 'util';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const randomBytesAsync = promisify(randomBytes);
const TOKEN_BYTES = 32; // 32 bytes = 64 hex characters
const TOKEN_EXPIRY_HOURS = 1; // Token expires in 1 hour

export async function createPasswordResetToken(userId: string) {
  // Invalidate any existing tokens for this user
  await prisma.passwordResetToken.updateMany({
    where: { 
      userId,
      used: false,
      expiresAt: { gt: new Date() } // Only unexpired tokens
    },
    data: { 
      used: true,
      expiresAt: new Date() // Set to now to mark as used
    }
  });

  // Generate a new token
  const token = (await randomBytesAsync(TOKEN_BYTES)).toString('hex');
  const expiresAt = new Date();
  expiresAt.setHours(expiresAt.getHours() + TOKEN_EXPIRY_HOURS);

  // Store the token in the database
  const dbToken = await prisma.passwordResetToken.create({
    data: {
      token,
      userId,
      expiresAt,
    },
  });

  return { token, expiresAt };
}

export async function validatePasswordResetToken(token: string) {
  const resetToken = await prisma.passwordResetToken.findUnique({
    where: { token },
    include: { user: true },
  });

  if (!resetToken || resetToken.used || resetToken.expiresAt < new Date()) {
    return null;
  }

  return resetToken.user;
}

export async function markTokenAsUsed(token: string) {
  return prisma.passwordResetToken.update({
    where: { token },
    data: { 
      used: true,
      expiresAt: new Date() // Set to now to ensure it's immediately expired
    },
  });
}
