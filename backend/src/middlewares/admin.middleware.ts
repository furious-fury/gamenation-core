import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const JWT_SECRET = process.env.JWT_SECRET!;

// Custom interface for authenticated requests
interface AuthRequest extends Request {
  user?: {
    id: string;
    email: string;
    username: string;
    role: string;
  };
}

interface JwtPayload {
  id: string;
  email: string;
  username: string;
  role: string;
  iat?: number;
  exp?: number;
}

export const requireAdmin = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      res.status(401).json({ message: 'Authorization token required' });
      return;
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, JWT_SECRET) as JwtPayload;
    
    // Get user from database to ensure role is current
    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: { 
        id: true, 
        email: true,
        username: true,
        role: true 
      }
    });

    if (!user) {
      res.status(401).json({ message: 'User not found' });
      return;
    }

    if (user.role !== 'ADMIN' && user.role !== 'MODERATOR') {
      res.status(403).json({ message: 'Insufficient permissions' });
      return;
    }

    // Set user on request object
    req.user = user;
    next();
  } catch (error) {
    console.error('Admin middleware error:', error);
    res.status(401).json({ message: 'Invalid or expired token' });
  }
};

export const requireStrictAdmin = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      res.status(401).json({ message: 'Authorization token required' });
      return;
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, JWT_SECRET) as JwtPayload;
    
    // Get user from database to ensure role is current
    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: { 
        id: true, 
        email: true,
        username: true,
        role: true 
      }
    });

    if (!user) {
      res.status(401).json({ message: 'User not found' });
      return;
    }

    if (user.role !== 'ADMIN') {
      res.status(403).json({ message: 'Admin access required' });
      return;
    }

    // Set user on request object
    req.user = user;
    next();
  } catch (error) {
    console.error('Strict admin middleware error:', error);
    res.status(401).json({ message: 'Invalid or expired token' });
  }
};
