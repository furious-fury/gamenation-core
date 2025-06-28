import { prisma } from '../lib/prisma';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET!;

interface DecodedToken {
  exp: number;
  id: string;
  [key: string]: any;
}

export const addToBlacklist = async (token: string, reason?: string): Promise<void> => {
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as DecodedToken;
    
    await prisma.blacklistedToken.create({
      data: {
        token,
        expiresAt: new Date(decoded.exp * 1000), // Convert to milliseconds
        userId: decoded.id,
        reason
      }
    });
  } catch (error) {
    // If token is invalid or expired, we still want to continue
    console.error('Error adding token to blacklist:', error);
  }
};

export const isTokenBlacklisted = async (token: string): Promise<boolean> => {
  try {
    const blacklisted = await prisma.blacklistedToken.findUnique({
      where: { token }
    });

    // If token is found in blacklist, it's blacklisted
    if (blacklisted) return true;

    // Clean up expired tokens
    await prisma.blacklistedToken.deleteMany({
      where: {
        expiresAt: {
          lt: new Date()
        }
      }
    });

    return false;
  } catch (error) {
    console.error('Error checking token blacklist:', error);
    // If there's an error, be safe and consider the token as blacklisted
    return true;
  }
};

export const revokeUserTokens = async (userId: string, reason?: string): Promise<void> => {
  try {
    // Get all active tokens for the user
    const userTokens = await prisma.refreshToken.findMany({
      where: {
        userId,
        revoked: false,
        expiresAt: {
          gt: new Date()
        }
      }
    });

    // Add all tokens to blacklist
    await Promise.all(
      userTokens.map(token => 
        addToBlacklist(token.token, reason || 'user_logout_all')
      )
    );
  } catch (error) {
    console.error('Error revoking user tokens:', error);
    throw error;
  }
};
