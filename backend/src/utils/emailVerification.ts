import { randomBytes } from 'crypto';
import { promisify } from 'util';
import { prisma } from '../lib/prisma';

const randomBytesAsync = promisify(randomBytes);
const TOKEN_BYTES = 32; // 32 bytes = 64 hex characters
const TOKEN_EXPIRY_HOURS = 24; // Verification links last a day

export async function createEmailVerificationToken(userId: string) {
  // Invalidate any existing unexpired tokens for this user
  await prisma.emailVerificationToken.updateMany({
    where: { userId, used: false, expiresAt: { gt: new Date() } },
    data: { used: true, expiresAt: new Date() },
  });

  const token = (await randomBytesAsync(TOKEN_BYTES)).toString('hex');
  const expiresAt = new Date();
  expiresAt.setHours(expiresAt.getHours() + TOKEN_EXPIRY_HOURS);

  await prisma.emailVerificationToken.create({
    data: { token, userId, expiresAt },
  });

  return { token, expiresAt };
}

export async function verifyEmailToken(token: string) {
  const record = await prisma.emailVerificationToken.findUnique({
    where: { token },
    include: { user: true },
  });

  if (!record || record.used || record.expiresAt < new Date()) {
    return null;
  }

  return record.user;
}

export async function markEmailVerificationTokenUsed(token: string) {
  return prisma.emailVerificationToken.update({
    where: { token },
    data: { used: true },
  });
}
