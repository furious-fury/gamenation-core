// backend/src/app.ts
import express, { Request, Response, NextFunction } from 'express';
import morgan from 'morgan';
import cors from 'cors';
import helmet from 'helmet';
import { errorHandler } from './middlewares/errorHandler';
import { requireAuth } from './middlewares/requireAuth';

//routes import
import authRoutes from './routes/auth.routes';
import adminRoutes from './routes/admin.routes';
import softAchievementRoutes from './routes/soft-achievement.routes';
import leaderboardRoutes from './routes/leaderboard.routes';
import teamRoutes from './routes/teams.routes';
import eventRoutes from './routes/event.routes';
import adminEventRoutes from './routes/admin/event.routes';
import achievementsRoutes from './routes/achievements.routes';

//prisma client
import { PrismaClient } from '@prisma/client';

//prisma instance
const prisma = new PrismaClient();

//initialize app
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

// Debug middleware to log all requests
app.use((req: Request, res: Response, next: NextFunction) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl}`);
  console.log('Headers:', req.headers);
  next();
});

// Health check route (static route)
app.get('/', (_req, res) => {
  res.json({ 
    message: 'Welcome to GameNationAfrica API',
    version: '1.0.0',
    status: 'operational',
    documentation: '/api'
  });
});

// API documentation route (static route)
app.get('/api', (_req, res) => {
  res.json({
    message: 'GameNationAfrica API',
    documentation: 'Available endpoints:',
    endpoints: {
      auth: {
        login: 'POST /api/auth/login',
        register: 'POST /api/auth/register',
        me: 'GET /api/auth/me'
      },
      achievements: 'GET /api/achievements',
      events: 'GET /api/events',
      leaderboard: 'GET /api/leaderboard',
      teams: 'GET /api/teams',
      admin: {
        achievements: 'GET /api/admin/achievements',
        events: 'POST|PUT|DELETE /api/admin/events',
        stats: 'GET /api/admin/stats',
        users: 'GET /api/admin/users'
      }
    },
    note: 'Some endpoints may require authentication'
  });
});

// Auth routes (public)
app.use('/api/auth', authRoutes);

// Apply requireAuth middleware to all admin routes
app.use('/api/admin', (req, res, next) => {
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
app.use('/api/admin', adminRoutes);
app.use('/api/admin/events', adminEventRoutes);

// Other feature routes (protected)
app.use('/api/achievements', requireAuth, achievementsRoutes);
app.use('/api/soft-achievements', requireAuth, softAchievementRoutes);
app.use('/api/leaderboard', requireAuth, leaderboardRoutes);
app.use('/api/teams', requireAuth, teamRoutes);
app.use('/api/events', requireAuth, eventRoutes);


// Test cleanup route
if (process.env.NODE_ENV === 'test') {
  app.post('/api/test/cleanup', async (req, res) => {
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
