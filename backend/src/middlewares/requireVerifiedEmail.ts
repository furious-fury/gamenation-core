// src/middlewares/requireVerifiedEmail.ts
import { Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma';
import { AuthRequest } from '../@types/AuthRequest';

/**
 * Blocks an action unless the authenticated user has verified their email.
 * Reads the flag fresh from the DB (it is not carried in the JWT). Mount after
 * requireAuth on sensitive write routes (submitting, nominating, voting).
 */
export const requireVerifiedEmail = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  if (!req.user) {
    res.status(401).json({ message: 'Authentication required' });
    return;
  }

  const user = await prisma.user.findUnique({
    where: { id: req.user.id },
    select: { emailVerified: true },
  });

  if (!user?.emailVerified) {
    res.status(403).json({
      message: 'Please verify your email address to perform this action',
    });
    return;
  }

  next();
};
