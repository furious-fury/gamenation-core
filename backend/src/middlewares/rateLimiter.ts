import rateLimit from 'express-rate-limit';
import { Request, Response, NextFunction } from 'express';
import { TooManyRequests } from '../utils/errors';

// Rate limit window configurations (in milliseconds)
const WINDOW_15_MIN = 15 * 60 * 1000; // 15 minutes
const WINDOW_10_MIN = 10 * 60 * 1000;  // 10 minutes
const WINDOW_1_MIN = 60 * 1000;        // 1 minute
const WINDOW_1_HOUR = 60 * 60 * 1000;  // 1 hour

/**
 * 🔴 High Risk - Authentication Routes
 * 5-10 requests per 10-15 minutes per IP
 */
const authLimiter = rateLimit({
  windowMs: WINDOW_10_MIN,
  max: 10, // 10 requests per 10 minutes per IP
  standardHeaders: true,
  legacyHeaders: false,
  message: 'Too many login attempts, please try again later.',
  handler: (req: Request, res: Response, next: NextFunction) => {
    next(new TooManyRequests('Too many login attempts, please try again in 10 minutes.'));
  }
});

/**
 * 🟠 Medium Risk - Vote/Nomination Routes
 * 20-30 requests per minute per user ID
 */
const voteNominationLimiter = rateLimit({
  windowMs: WINDOW_1_MIN,
  max: 25, // 25 requests per minute per user
  keyGenerator: (req) => {
    // Use user ID if authenticated, fall back to IP. Requests with neither
    // share one bucket, as they did before.
    return req.user?.id || req.ip || 'unknown-ip';
  },
  message: 'Too many votes/nominations, please slow down.'
});

/**
 * 🟠 Medium Risk - Submission Routes
 * 5-10 requests per hour per user
 */
const submissionLimiter = rateLimit({
  windowMs: WINDOW_1_HOUR,
  max: 8, // 8 submissions per hour per user
  keyGenerator: (req) => req.user?.id || req.ip || 'unknown-ip',
  message: 'Too many submissions, please try again later.'
});

/**
 * 🟢 Low Risk - Public Read Routes
 * 60-100 requests per minute per IP
 */
const readLimiter = rateLimit({
  windowMs: WINDOW_1_MIN,
  max: 80, // 80 requests per minute per IP
  message: 'Too many requests, please slow down.'
});

/**
 * 🔴 High Risk - Admin Routes
 * 2-5 requests per second per user/IP
 */
const adminLimiter = rateLimit({
  windowMs: 1000, // 1 second
  max: 3, // 3 requests per second
  keyGenerator: (req) => req.user?.id || req.ip || 'unknown-ip',
  message: 'Too many admin requests, please slow down.'
});

export {
  authLimiter,
  voteNominationLimiter as voteLimiter,
  submissionLimiter,
  readLimiter,
  adminLimiter
};
