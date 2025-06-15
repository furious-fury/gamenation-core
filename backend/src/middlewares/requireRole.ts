import { Request, Response, NextFunction, RequestHandler } from 'express';
import { AuthRequest } from '../types/AuthRequest';

/**
 * Middleware factory to check if user has one of the required roles
 * @param roles Array of allowed roles (e.g., ['ADMIN', 'MODERATOR'])
 * @returns Express middleware function
 */
const requireRole = (roles: string[]): RequestHandler => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const authReq = req as AuthRequest;
    
    if (!authReq.user) {
      res.status(401).json({ message: 'Authentication required' });
      return;
    }

    if (!roles.includes(authReq.user.role)) {
      res.status(403).json({ 
        message: `Access denied. Required roles: ${roles.join(', ')}` 
      });
      return;
    }

    next();
  };
};

export { requireRole };
