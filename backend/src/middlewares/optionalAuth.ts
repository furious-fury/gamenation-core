// src/middlewares/optionalAuth.ts
import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { JwtPayload } from '../@types/JwtPayload';
import { AuthRequest } from '../@types/AuthRequest';
import { isTokenBlacklisted } from '../utils/tokenBlacklist';

const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  throw new Error('JWT_SECRET is not defined');
}

/**
 * Populates req.user when a valid Bearer token is present, but never rejects the
 * request — anonymous callers simply proceed with no user. Use this on public
 * read routes that also want to personalize/authorize when a token happens to be
 * supplied (e.g. an admin viewing non-approved records). Protect writes with
 * requireAuth per-route.
 */
export const optionalAuth = async (
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> => {
  const authHeader = req.headers.authorization;

  if (!authHeader?.startsWith('Bearer ')) {
    return next();
  }

  const token = authHeader.split(' ')[1];

  try {
    if (await isTokenBlacklisted(token)) {
      return next();
    }

    const payload = jwt.verify(token, JWT_SECRET) as JwtPayload;
    if (payload.id && payload.role) {
      (req as AuthRequest).user = {
        id: payload.id,
        email: payload.email,
        username: payload.username,
        role: payload.role,
        fullName: payload.fullName,
      };
    }
  } catch {
    // Invalid or expired token — treat as an anonymous request.
  }

  next();
};
