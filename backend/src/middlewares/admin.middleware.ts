// src/middlewares/admin.middleware.ts
import { Response, NextFunction } from 'express';
import { Role } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { AuthRequest } from '../@types/AuthRequest';

export const requireAdmin = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Authentication required' });
      return;
    }

    // Get fresh user data from DB so role/status are current (not stale from the JWT)
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { role: true, status: true }
    });

    if (!user) {
      res.status(401).json({ message: 'User not found' });
      return;
    }

    if (user.status !== 'ACTIVE') {
      res.status(403).json({ message: 'Account is not active' });
      return;
    }

    if (
      user.role !== Role.ADMIN &&
      user.role !== Role.MODERATOR &&
      user.role !== Role.SUPER_ADMIN
    ) {
      res.status(403).json({ message: 'Admin or moderator access required' });
      return;
    }

    // Keep the role fresh for downstream authorization (not the stale JWT value).
    req.user.role = user.role;
    next();
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const requireStrictAdmin = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Authentication required' });
      return;
    }

    // Get fresh user data from DB so role/status are current (not stale from the JWT)
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { role: true, status: true }
    });

    if (!user) {
      res.status(401).json({ message: 'User not found' });
      return;
    }

    if (user.status !== 'ACTIVE') {
      res.status(403).json({ message: 'Account is not active' });
      return;
    }

    if (user.role !== Role.ADMIN && user.role !== Role.SUPER_ADMIN) {
      res.status(403).json({ message: 'Admin access required' });
      return;
    }

    // Keep the role fresh for downstream authorization (not the stale JWT value).
    req.user.role = user.role;
    next();
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};