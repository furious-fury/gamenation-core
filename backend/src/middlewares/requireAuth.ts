// src/middlewares/requireAuth.ts
import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { Role } from '@prisma/client';
import { JwtPayload } from '../@types/JwtPayload';
import { AuthRequest } from '../@types/AuthRequest';
import { isTokenBlacklisted } from '../utils/tokenBlacklist';

// Ensure JWT_SECRET is set
const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  throw new Error('JWT_SECRET is not defined');
}

export const requireAuth = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  const authHeader = req.headers.authorization;
  
  if (!authHeader?.startsWith('Bearer ')) {
    res.status(401).json({ message: 'Authentication required' });
    return;
  }

  const token = authHeader.split(' ')[1];

  try {
    // Check if token is blacklisted
    const isBlacklisted = await isTokenBlacklisted(token);
    if (isBlacklisted) {
      res.status(401).json({ message: 'Token has been revoked' });
      return;
    }

    const payload = jwt.verify(token, JWT_SECRET) as JwtPayload;
    
    if (!payload.id || !payload.role) {
      res.status(401).json({ message: 'Invalid token' });
      return;
    }
    
    // Set user on request object
    (req as AuthRequest).user = {
      id: payload.id,
      email: payload.email,
      username: payload.username,
      role: payload.role,
      fullName: payload.fullName
    };
    
    next();
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      res.status(401).json({ message: 'Token expired' });
    } else if (error instanceof jwt.JsonWebTokenError) {
      res.status(401).json({ 
        message: 'Invalid token',
        details: error.message 
      });
    } else {
      console.error('Authentication error:', error);
      res.status(500).json({ message: 'Authentication failed' });
    }
  }
};

// This ensures TypeScript knows about the user property on the request object
declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        email: string;
        username: string;
        fullName: string;
        role: Role;
      };
    }
  }
}