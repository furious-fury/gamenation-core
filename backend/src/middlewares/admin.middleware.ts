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

    if (user.role !== Role.ADMIN && user.role !== Role.MODERATOR) {
      res.status(403).json({ message: 'Admin or moderator access required' });
      return;
    }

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

    if (user.role !== Role.ADMIN) {
      res.status(403).json({ message: 'Admin access required' });
      return;
    }

    next();
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};