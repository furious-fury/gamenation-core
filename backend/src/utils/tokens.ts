import { PrismaClient } from '@prisma/client';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';

const prisma = new PrismaClient();
const JWT_SECRET = process.env.JWT_SECRET!;

// Generate access token (1 hour expiry)
export const generateAccessToken = (user: { id: string; email: string; username: string; role: string }) => {
  return jwt.sign(
    { 
      id: user.id,
      email: user.email,
      username: user.username,
      role: user.role,
      type: 'access'
    }, 
    JWT_SECRET, 
    { expiresIn: '1h' }
  );
};

// Generate refresh token (7 days expiry, stored in DB)
export const generateRefreshToken = async (userId: string) => {
  const token = uuidv4();
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 7); // 7 days from now

  const refreshToken = await prisma.refreshToken.create({
    data: {
      token,
      userId,
      expiresAt,
    },
  });

  return refreshToken.token;
};

// Verify refresh token and return user if valid
export const verifyRefreshToken = async (token: string) => {
  // Check if token exists and is not revoked
  const refreshToken = await prisma.refreshToken.findUnique({
    where: { token },
    include: { user: true },
  });

  if (!refreshToken || refreshToken.revoked || refreshToken.expiresAt < new Date()) {
    return null;
  }

  return refreshToken.user;
};

// Revoke a refresh token
export const revokeRefreshToken = async (token: string) => {
  return prisma.refreshToken.update({
    where: { token },
    data: {
      revoked: true,
      revokedAt: new Date(),
    },
  });
};

// Revoke all refresh tokens for a user
export const revokeAllUserRefreshTokens = async (userId: string) => {
  return prisma.refreshToken.updateMany({
    where: { 
      userId,
      revoked: false,
      expiresAt: { gt: new Date() } // Only update non-expired tokens
    },
    data: {
      revoked: true,
      revokedAt: new Date(),
    },
  });
};
