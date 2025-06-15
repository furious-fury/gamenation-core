// backend/src/app.ts
import express, { Request, Response } from 'express';
import morgan from 'morgan';
import cors from 'cors';
import helmet from 'helmet';
import routes from './routes'; // This will export a combined router
import { errorHandler } from './middlewares/errorHandler';

//routes import
import authRoutes from './routes/auth.routes';
import adminRoutes from './routes/admin.routes';
import voteRoutes from './routes/vote.routes';
import softAchievementRoutes from './routes/soft-achievement.routes';
import leaderboardRoutes from './routes/leaderboard.routes';
import teamRoutes from './routes/teams.routes';
import eventRoutes from './routes/events.routes';
import achievementsRoutes from './routes/achievements.routes';
export const app = express();

// Middleware
app.use(helmet());
app.use(cors());
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Auth routes
app.use("/api/auth", authRoutes);

// Admin routes
app.use("/api/admin", adminRoutes);

//Vote routes
app.use("/api/vote", voteRoutes);

//Achievements routes
app.use("/api/achievements", achievementsRoutes);

//Soft achievement routes
app.use("/api/soft-achievements", softAchievementRoutes);

// Leaderboard routes
app.use("/api/leaderboard", leaderboardRoutes);

//Team routes
app.use("/api/teams", teamRoutes);

//Event routes
app.use("/api/events", eventRoutes);


// Other routes
app.use('/api', routes);

// Health check route
app.get('/', (_req, res) => {
  res.json({ message: 'Welcome to GameNationAfrica API' });
});

// Add this before the error handler if you need a 404 handler
app.use((req: Request, res: Response) => {
  res.status(404).json({ 
    message: 'Route not found',
    path: req.path,
    method: req.method
  });
});

// Global error handler
app.use(errorHandler);
