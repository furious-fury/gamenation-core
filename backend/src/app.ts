// backend/src/app.ts
import express, { Request, Response, NextFunction } from 'express';
import morgan from 'morgan';
import cors from 'cors';
import helmet from 'helmet';
import { errorHandler } from './middlewares/errorHandler';
import { requireAuth } from './middlewares/requireAuth';
import { requireAdmin } from './middlewares/admin.middleware';
import { defaultLimiter, authLimiter, apiLimiter, sensitiveLimiter } from './middlewares/rateLimiter'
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

// Prisma client
import { PrismaClient } from '@prisma/client';

// Prisma instance
const prisma = new PrismaClient();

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

// Apply rate limiting to all routes
app.use(defaultLimiter);

// Health check route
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

// Apply API rate limiting to all API routes
app.use(API_BASE, apiLimiter);

// Auth routes (public)
app.use(`${API_BASE}${ROUTES.AUTH}`, authLimiter, authRoutes);

// Public routes (no auth required)
app.use(`${API_BASE}${ROUTES.GAMES}`, gameRoutes);
app.use(`${API_BASE}/categories`, categoryRoutes);

// Apply requireAuth middleware to all admin routes
app.use(`${API_BASE}${ROUTES.ADMIN}`, (req, res, next) => {
  console.log('Applying requireAuth to:', req.originalUrl);
  requireAuth(req, res, (err?: any) => {
    if (err) {
      console.error('Auth error:', err);
      return res.status(401).json({ message: 'Authentication failed' });
    }
    console.log('User authenticated:', (req as any).user);
    next();
  });
});

// Admin routes (protected by requireAuth)
app.use(`${API_BASE}${ROUTES.ADMIN}`, adminRoutes);
app.use(`${API_BASE}${ROUTES.ADMIN}${ROUTES.EVENTS}`, adminEventRoutes);

// Audit routes (admin only)
app.use(`${API_BASE}/audit`, requireAuth, auditRoutes);

// Apply sensitive rate limiting to specific routes
app.use(`${API_BASE}${ROUTES.ADMIN}/users`, requireAuth, requireAdmin, sensitiveLimiter);
app.use(`${API_BASE}${ROUTES.ADMIN}/achievements`, requireAuth, requireAdmin, sensitiveLimiter);

// Other feature routes (protected)
app.use(`${API_BASE}${ROUTES.ACHIEVEMENTS}`, requireAuth, achievementsRoutes);
app.use(`${API_BASE}${ROUTES.SOFT_ACHIEVEMENTS}`, requireAuth, softAchievementRoutes);
app.use(`${API_BASE}${ROUTES.LEADERBOARD}`, requireAuth, leaderboardRoutes);
app.use(`${API_BASE}${ROUTES.TEAMS}`, requireAuth, teamRoutes);
app.use(`${API_BASE}${ROUTES.EVENTS}`, requireAuth, eventRoutes);
app.use(`${API_BASE}${ROUTES.PLAYERS}`, requireAuth, playerRoutes);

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
