// src/middlewares/admin.middleware.ts
import { Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma';
import { AuthRequest } from '../@types/AuthRequest';

export const requireAdmin = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    console.log('Admin Middleware - User:', req.user);
    
    if (!req.user) {
      console.error('No user in request - check requireAuth middleware');
      res.status(401).json({ message: 'Authentication required' });
      return;
    }

    // Get fresh user data from DB to ensure role is current
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { role: true }
    });

    console.log('DB User Role:', user?.role);

    if (!user) {
      console.error('User not found in database');
      res.status(401).json({ message: 'User not found' });
      return;
    }

    if (user.role !== 'ADMIN' && user.role !== 'MODERATOR') {
      console.error('Insufficient permissions for user:', req.user.id);
      res.status(403).json({ message: 'Admin or moderator access required' });
      return;
    }

    next();
  } catch (error) {
    console.error('Admin middleware error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const requireStrictAdmin = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    console.log('Strict Admin Middleware - User:', req.user);
    
    if (!req.user) {
      console.error('No user in request - check requireAuth middleware');
      res.status(401).json({ message: 'Authentication required' });
      return;
    }

    // Get fresh user data from DB to ensure role is current
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { role: true }
    });

    console.log('DB User Role (Strict):', user?.role);

    if (!user) {
      console.error('User not found in database');
      res.status(401).json({ message: 'User not found' });
      return;
    }

    if (user.role !== 'ADMIN') {
      console.error('Insufficient permissions for user:', req.user.id);
      res.status(403).json({ message: 'Admin access required' });
      return;
    }

    next();
  } catch (error) {
    console.error('Strict admin middleware error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};