import rateLimit from 'express-rate-limit';
import { Request, Response, NextFunction } from 'express';
import { TooManyRequests } from '../utils/errors';

// Rate limit window in milliseconds (15 minutes)
const WINDOW_MS = 15 * 60 * 1000; 

// Default rate limit configuration
const defaultLimiter = rateLimit({
  windowMs: WINDOW_MS,
  max: 100, // limit each IP to 100 requests per windowMs
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
  message: 'Too many requests, please try again later.',
  handler: (req: Request, res: Response, next: NextFunction) => {
    next(new TooManyRequests('Too many requests, please try again later.'));
  }
});

// Stricter rate limit for authentication endpoints
const authLimiter = rateLimit({
  windowMs: WINDOW_MS,
  max: 10, // limit each IP to 10 requests per windowMs for auth endpoints
  message: 'Too many attempts, please try again later.',
  handler: (req: Request, res: Response, next: NextFunction) => {
    next(new TooManyRequests('Too many attempts, please try again later.'));
  }
});

// Stricter rate limit for API endpoints
const apiLimiter = rateLimit({
  windowMs: WINDOW_MS,
  max: 200, // limit each IP to 200 requests per windowMs for API endpoints
  message: 'Too many API requests, please try again later.'
});

// Very strict rate limit for sensitive operations
const sensitiveLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 5, // limit each IP to 5 requests per hour for sensitive operations
  message: 'Too many attempts, please try again in an hour.'
});

export {
  defaultLimiter,
  authLimiter,
  apiLimiter,
  sensitiveLimiter
};
