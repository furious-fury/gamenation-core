// src/__tests__/admin.routes.test.ts
import request from 'supertest';
import express, { Response, NextFunction } from 'express';
import adminRoutes from '../../src/routes/admin.routes';
import * as adminController from '../../src/controllers/admin.controller';
import { mockAdminUser, AuthenticatedRequest } from './test-utils';
import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import { prismaMock } from './setup';

// Mock the admin controller
jest.mock('../../src/controllers/admin.controller');

const app = express();
app.use(express.json());

// Add middleware to set up authenticated admin user
app.use((req: AuthenticatedRequest, _res: Response, next: NextFunction) => {
  // Simulate an authenticated admin user
  req.user = { ...mockAdminUser, role: 'ADMIN' };
  next();
});

app.use('/admin', adminRoutes);

describe('Admin Routes', () => {
  jest.setTimeout(30000);

  beforeEach(() => {
    jest.clearAllMocks();
    
    // Mock Prisma to return an admin user
    prismaMock.user.findUnique.mockResolvedValue({
      ...mockAdminUser,
      role: 'ADMIN',
    });
  });

  describe('GET /admin/stats', () => {
    it('should call getAdminStats controller', async () => {
      const mockStats = { users: 10, achievements: 20 };
      
      // Mock implementation
      (adminController.getAdminStats as jest.Mock).mockImplementation((_req: any, res: any) => {
        res.json(mockStats);
      });

      const response = await request(app)
        .get('/admin/stats')
        .expect(200);

      expect(response.body).toEqual(mockStats);
      expect(adminController.getAdminStats).toHaveBeenCalled();
    });
  });
});