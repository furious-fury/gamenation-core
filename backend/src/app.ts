// backend/src/app.ts
import express from 'express';
import morgan from 'morgan';
import cors from 'cors';
import helmet from 'helmet';
import routes from './routes'; // This will export a combined router
import { errorHandler } from './middlewares/errorHandler';

//routes import
import authRoutes from './routes/auth.routes';
import adminRoutes from './routes/admin.routes';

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

// Other routes
app.use('/api', routes);

// Health check route
app.get('/', (_req, res) => {
  res.json({ message: 'Welcome to GameNationAfrica API' });
});

// Global error handler
app.use(errorHandler);
