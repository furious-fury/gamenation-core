// backend/src/app.ts
import express, { Request, Response, NextFunction } from 'express';
import morgan from 'morgan';
import cors from 'cors';
import helmet from 'helmet';
import { errorHandler } from './middlewares/errorHandler';
import { requireAuth } from './middlewares/requireAuth';
import { optionalAuth } from './middlewares/optionalAuth';
import { requireAdmin } from './middlewares/admin.middleware';
import { authLimiter, voteLimiter, submissionLimiter, readLimiter, adminLimiter } from './middlewares/rateLimiter'
import { API_BASE, ROUTES } from './constants/api';

// Import routes
import authRoutes from './routes/auth.routes';
import { gameRoutes } from './routes/game.routes';
import achievementsRoutes from './routes/achievements.routes';
import adminRoutes from './routes/admin.routes';
import auditRoutes from './routes/audit.routes';
import softAchievementRoutes from './routes/soft-achievement.routes';
import leaderboardRoutes from './routes/leaderboard.routes';
import teamRoutes from './routes/teams.routes';
import eventRoutes from './routes/event.routes';
import adminEventRoutes from './routes/admin/event.routes';
import playerRoutes from './routes/player.routes';
import categoryRoutes from './routes/category.routes';

// Prisma client (shared singleton)
import { prisma } from './lib/prisma';

// Initialize app
export const app = express();

// CORS configuration
const corsOptions = {
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'Accept']
};

// Middleware
app.use(helmet());
app.use(cors(corsOptions));
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check route (no rate limiting)
app.get('/', (_req, res) => {
  res.json({ 
    message: 'Welcome to GameNationAfrica API',
    version: '1.0.0',
    status: 'operational',
    documentation: API_BASE
  });
});

// API documentation route
app.get(API_BASE, (_req, res) => {
  res.json({
    message: 'GameNationAfrica API',
    documentation: 'Available endpoints:',
    endpoints: {
      auth: {
        login: `POST ${API_BASE}${ROUTES.AUTH}/login`,
        register: `POST ${API_BASE}${ROUTES.AUTH}/register`,
        me: `GET ${API_BASE}${ROUTES.AUTH}/me`
      },
      games: {
        getAll: `GET ${API_BASE}${ROUTES.GAMES}`,
        create: `POST ${API_BASE}${ROUTES.GAMES} (Admin only)`
      },
      achievements: `GET ${API_BASE}${ROUTES.ACHIEVEMENTS}`,
      categories: `GET ${API_BASE}/categories`,
      events: `GET ${API_BASE}${ROUTES.EVENTS}`,
      leaderboard: `GET ${API_BASE}${ROUTES.LEADERBOARD}`,
      teams: `GET ${API_BASE}${ROUTES.TEAMS}`,
      admin: {
        achievements: `GET ${API_BASE}${ROUTES.ADMIN}${ROUTES.ACHIEVEMENTS}`,
        events: `POST|PUT|DELETE ${API_BASE}${ROUTES.ADMIN}${ROUTES.EVENTS}`,
        stats: `GET ${API_BASE}${ROUTES.ADMIN}/stats`,
        users: `GET ${API_BASE}${ROUTES.ADMIN}/users`
      }
    },
    note: 'Some endpoints may require authentication'
  });
});

// Apply read rate limiting to public read routes
app.use([
  `${API_BASE}${ROUTES.GAMES}`,
  `${API_BASE}/categories`,
  `${API_BASE}${ROUTES.ACHIEVEMENTS}`,
  `${API_BASE}${ROUTES.LEADERBOARD}`
], readLimiter);

// Auth routes (with strict rate limiting)
app.use(`${API_BASE}${ROUTES.AUTH}`, authLimiter, authRoutes);

// Public routes (with read rate limiting)
app.use(`${API_BASE}${ROUTES.GAMES}`, gameRoutes);
app.use(`${API_BASE}/categories`, categoryRoutes);

// Apply requireAuth middleware to all admin routes
// (requireAuth already responds with 401 on failure, so no wrapper is needed)
app.use(`${API_BASE}${ROUTES.ADMIN}`, requireAuth);

// Admin routes (with admin rate limiting)
app.use(`${API_BASE}${ROUTES.ADMIN}`, adminLimiter, adminRoutes);
app.use(`${API_BASE}${ROUTES.ADMIN}${ROUTES.EVENTS}`, adminLimiter, adminEventRoutes);

// Audit routes (admin only with admin rate limiting)
app.use(`${API_BASE}/audit`, requireAuth, adminLimiter, auditRoutes);

// Admin user and achievement routes with admin rate limiting
app.use(`${API_BASE}${ROUTES.ADMIN}/users`, requireAuth, requireAdmin, adminLimiter);
app.use(`${API_BASE}${ROUTES.ADMIN}/achievements`, requireAuth, requireAdmin, adminLimiter);

// Achievements: reads are public (optionalAuth), writes are protected per-route.
app.use(`${API_BASE}${ROUTES.ACHIEVEMENTS}`, [
  optionalAuth,
  // Apply submission limiter to POST/PUT/DELETE methods
  (req: Request, res: Response, next: NextFunction) => {
    if (['POST', 'PUT', 'DELETE'].includes(req.method)) {
      return submissionLimiter(req, res, next);
    }
    next();
  },
  achievementsRoutes
]);

// Apply vote limiter to voting endpoints
app.use(`${API_BASE}${ROUTES.ACHIEVEMENTS}/:id/vote`, requireAuth, voteLimiter);

// Apply submission limiter to soft achievement nominations
app.use(`${API_BASE}${ROUTES.SOFT_ACHIEVEMENTS}`, [
  requireAuth,
  (req: Request, res: Response, next: NextFunction) => {
    if (req.method === 'POST' || req.method === 'PUT') {
      return submissionLimiter(req, res, next);
    }
    next();
  },
  softAchievementRoutes
]);

// Apply vote limiter to soft achievement voting
app.use(`${API_BASE}${ROUTES.SOFT_ACHIEVEMENTS}/:id/vote`, requireAuth, voteLimiter);

// Public read surfaces (per PRD): leaderboards are fully public; player profiles
// are public for reads while player.routes protects its own write routes with
// requireAuth (optionalAuth still populates req.user when a token is supplied).
app.use(`${API_BASE}${ROUTES.LEADERBOARD}`, readLimiter, leaderboardRoutes);
app.use(`${API_BASE}${ROUTES.PLAYERS}`, optionalAuth, readLimiter, playerRoutes);

// Still authenticated (not part of the public read surface).
app.use(`${API_BASE}${ROUTES.TEAMS}`, requireAuth, readLimiter, teamRoutes);
app.use(`${API_BASE}${ROUTES.EVENTS}`, requireAuth, readLimiter, eventRoutes);

// Test cleanup route
if (process.env.NODE_ENV === 'test') {
  app.post(`${API_BASE}/test/cleanup`, async (req, res) => {
    try {
      // Delete all data in the correct order to respect foreign key constraints
      await prisma.vote.deleteMany();
      await prisma.softVote.deleteMany();
      await prisma.softNomination.deleteMany();
      await prisma.softAchievement.deleteMany();
      await prisma.achievement.deleteMany();
      await prisma.achievementCategory.deleteMany();
      await prisma.playerStat.deleteMany();
      await prisma.event.deleteMany();
      await prisma.team.deleteMany();
      await prisma.user.deleteMany({
        where: {
          email: {
            contains: 'test'
          }
        }
      });
      res.status(200).json({ message: 'Test data cleaned up' });
    } catch (error) {
      console.error('Cleanup error:', error);
      res.status(500).json({ error: 'Failed to clean up test data' });
    }
  });
}

// 404 handler for all routes
app.use((_req: Request, res: Response) => {
  res.status(404).json({ message: 'Not Found' });
});

// Global error handler
app.use(errorHandler);
