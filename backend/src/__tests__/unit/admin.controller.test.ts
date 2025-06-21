// src/__tests__/admin.controller.test.ts
import { Request, Response } from 'express';
import { prismaMock } from '../setup';
import * as adminController from '../../controllers/admin.controller';
import { mockRequest, mockResponse } from '../test-utils';
import { AchievementStatus, Role } from '@prisma/client';
import { describe, it, expect, beforeEach, jest } from '@jest/globals';

// Extend the Express Request type to include user
interface AuthRequest extends Request {
  user?: {
    id: string;
    email: string;
    username: string;
    role: Role;
  };
}

const mockAchievement = {
  id: 'ach-1',
  title: 'Test Achievement',
  description: 'Test description',
  game: 'Test Game',
  userId: 'user-1',
  categoryId: 'cat-1',
  status: 'PENDING' as AchievementStatus,
  verifiedBy: null,
  verifiedAt: null,
  rejectionReason: null,
  createdAt: new Date(),
  updatedAt: new Date(),
  user: {
    id: 'user-1',
    username: 'testuser',
    email: 'test@test.com'
  },
  category: {
    id: 'cat-1',
    name: 'Test Category'
  },
  votes: []
};

describe('Admin Controller', () => {
  let req: AuthRequest;
  let res: jest.Mocked<Response>;

  beforeEach(() => {
    jest.clearAllMocks();
    // Create a mock request with a user
    req = {
      ...mockRequest(),
      user: {
        id: 'admin-1',
        email: 'admin@test.com',
        username: 'admin',
        role: 'ADMIN' as Role
      }
    } as AuthRequest;
    res = mockResponse() as jest.Mocked<Response>;
  });

  describe('getPendingAchievements', () => {
    it('should return pending achievements', async () => {
      prismaMock.achievement.findMany.mockResolvedValue([mockAchievement]);

      await adminController.getPendingAchievements(req, res);

      expect(prismaMock.achievement.findMany).toHaveBeenCalledWith({
        where: { status: 'PENDING' },
        include: {
          user: { select: { id: true, username: true, email: true } },
          category: { select: { id: true, name: true } },
          votes: { include: { user: { select: { username: true } } } }
        },
        orderBy: { createdAt: 'desc' }
      });
      expect(res.json).toHaveBeenCalledWith({
        achievements: [mockAchievement],
        total: 1
      });
    });
  });
});