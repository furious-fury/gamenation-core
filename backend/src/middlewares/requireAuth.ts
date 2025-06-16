// src/middlewares/requireAuth.ts
import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { JwtPayload } from '../@types/JwtPayload';
import { AuthRequest } from '../@types/AuthRequest';

// Ensure JWT_SECRET is set
const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  console.error('FATAL ERROR: JWT_SECRET is not defined.');
  console.error('Please set the JWT_SECRET environment variable.');
  process.exit(1);
}

export const requireAuth = (req: Request, res: Response, next: NextFunction): void => {
  console.log('requireAuth middleware called');
  
  const authHeader = req.headers.authorization;
  
  if (!authHeader?.startsWith('Bearer ')) {
    console.log('No Bearer token found');
    res.status(401).json({ message: 'Authentication required' });
    return;
  }

  const token = authHeader.split(' ')[1];
  console.log('Token found:', token ? 'yes' : 'no');

  try {
    console.log('Verifying token with secret:', JWT_SECRET ? 'Secret is set' : 'Secret is NOT set');
    const payload = jwt.verify(token, JWT_SECRET) as JwtPayload;
    console.log('JWT Payload:', payload);
    
    if (!payload.id || !payload.role) {
      console.log('Invalid token payload - missing required fields');
      res.status(401).json({ message: 'Invalid token' });
      return;
    }
    
    // Set user on request object
    (req as AuthRequest).user = {
      id: payload.id,
      email: payload.email,
      username: payload.username,
      role: payload.role
    };
    
    console.log('User set on request:', (req as AuthRequest).user);
    next();
  } catch (error) {
    console.error('JWT verification error:', error);
    if (error instanceof jwt.TokenExpiredError) {
      res.status(401).json({ message: 'Token expired' });
    } else if (error instanceof jwt.JsonWebTokenError) {
      console.error('JWT Error Details:', {
        name: error.name,
        message: error.message,
        stack: error.stack
      });
      res.status(401).json({ 
        message: 'Invalid token',
        details: error.message 
      });
    } else {
      console.error('Unexpected error in requireAuth:', error);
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
        role: string;
      };
    }
  }
}