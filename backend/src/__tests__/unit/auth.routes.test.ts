// src/__tests__/unit/auth.routes.test.ts
import request from 'supertest';
import express, { NextFunction, Request, Response } from 'express';
import { Role } from '@prisma/client';
import { describe, it, expect, beforeAll, afterEach, jest } from '@jest/globals';

// Create a mock middleware with proper typing
const createMockRequireAuth = () => {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (req.headers.authorization?.startsWith('Bearer ')) {
      (req as any).user = { 
        id: 'user-123',
        email: 'test@example.com',
        username: 'testuser',
        role: 'PLAYER' as Role
      };
    }
    next();
  };
};

// Mock the requireAuth middleware
const mockRequireAuth = jest.fn(createMockRequireAuth());

jest.mock('../../middlewares/requireAuth', () => ({
  requireAuth: mockRequireAuth
}));

// Import the routes after setting up the mock
import authRoutes from '../../routes/auth.routes';

// Mock the auth controller. Every handler that auth.routes imports must be
// stubbed here, otherwise route registration receives `undefined` and throws.
jest.mock('../../controllers/auth.controller', () => {
  const mockUser = {
    id: '1',
    email: 'test@example.com',
    username: 'testuser',
    role: 'PLAYER' as Role,
  };

  return {
    register: jest.fn((_req: Request, res: Response) =>
      res.status(201).json({ token: 'test-token', user: mockUser })
    ),
    login: jest.fn((_req: Request, res: Response) =>
      res.status(200).json({ token: 'test-token', user: mockUser })
    ),
    refreshToken: jest.fn((_req: Request, res: Response) =>
      res.status(200).json({ accessToken: 'new-access-token', expiresIn: 3600 })
    ),
    getMe: jest.fn((req: Request, res: Response) => {
      if ((req as any).user) {
        return res.status(200).json({ user: (req as any).user });
      }
      return res.status(401).json({ message: 'Not authenticated' });
    }),
    logout: jest.fn((_req: Request, res: Response) =>
      res.status(200).json({ message: 'Logged out' })
    ),
    logoutAll: jest.fn((_req: Request, res: Response) =>
      res.status(200).json({ message: 'Logged out of all devices' })
    ),
    logoutWithBlacklist: jest.fn((_req: Request, res: Response) =>
      res.status(200).json({ message: 'Logged out securely' })
    ),
    forgotPassword: jest.fn((_req: Request, res: Response) =>
      res.status(200).json({ message: 'If an account exists, a reset link was sent' })
    ),
    resetPassword: jest.fn((_req: Request, res: Response) =>
      res.status(200).json({ message: 'Password reset successful' })
    ),
    verifyEmail: jest.fn((_req: Request, res: Response) =>
      res.status(200).json({ message: 'Email verified successfully' })
    ),
    resendVerification: jest.fn((_req: Request, res: Response) =>
      res.status(200).json({ message: 'If an unverified account with that email exists, a verification link has been sent' })
    ),
  };
});

describe('Auth Routes', () => {
  let app: express.Express;

  beforeAll(() => {
    const testApp = express();
    testApp.use(express.json());
    testApp.use('/auth', authRoutes);
    app = testApp;
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('POST /auth/signup', () => {
    it('should register a new user', async () => {
      const response = await request(app)
        .post('/auth/signup')
        .send({
          email: 'test@example.com',
          username: 'testuser',
          password: 'password123'
        });

      expect(response.status).toBe(201);
      expect(response.body).toHaveProperty('token');
      expect(response.body).toHaveProperty('user');
    });
  });

  describe('POST /auth/login', () => {
    it('should login an existing user', async () => {
      const response = await request(app)
        .post('/auth/login')
        .send({
          email: 'test@example.com',
          password: 'password123'
        });

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('token');
      expect(response.body).toHaveProperty('user');
    });
  });

  describe('GET /auth/me', () => {
    it('should return current user when authenticated', async () => {
      const response = await request(app)
        .get('/auth/me')
        .set('Authorization', 'Bearer valid-token');

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('user');
    });

    it('should return 401 when not authenticated', async () => {
      // Override the mock for this specific test
      mockRequireAuth.mockImplementationOnce((_req: Request, _res: Response, next: NextFunction) => {
        // Don't set req.user to simulate unauthenticated
        return next();
      });

      const response = await request(app)
        .get('/auth/me');

      expect(response.status).toBe(401);
    });
  });

  describe('POST /auth/logout', () => {
    it('should log out the user', async () => {
      const response = await request(app)
        .post('/auth/logout');

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('message', 'Logged out');
    });
  });

  describe('POST /auth/logout-all', () => {
    it('should log out the user from all devices', async () => {
      const response = await request(app)
        .post('/auth/logout-all')
        .set('Authorization', 'Bearer valid-token');

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('message', 'Logged out of all devices');
    });
  });
});