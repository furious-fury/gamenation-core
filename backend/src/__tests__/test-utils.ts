// src/__tests__/test-utils.ts
import { Request, Response, NextFunction } from 'express';
import { User, AchievementStatus, Role } from '@prisma/client';

export interface AuthenticatedRequest extends Request {
  user?: User;
}

const baseDate = new Date();

export const mockUsers = {
  admin: {
    id: 'admin-123',
    email: 'admin@test.com',
    username: 'testadmin',
    password: 'hashedpassword',
    role: 'ADMIN' as Role,
    createdAt: baseDate,
    updatedAt: baseDate,
  },
  moderator: {
    id: 'moderator-123',
    email: 'moderator@test.com',
    username: 'testmoderator',
    password: 'hashedpassword',
    role: 'MODERATOR' as Role,
    createdAt: new Date(baseDate.getTime() + 1000),
    updatedAt: new Date(baseDate.getTime() + 1000),
  },
  user: {
    id: 'user-123',
    email: 'user@test.com',
    username: 'testuser',
    password: 'hashedpassword',
    role: 'PLAYER' as Role,
    createdAt: new Date(baseDate.getTime() + 2000),
    updatedAt: new Date(baseDate.getTime() + 2000),
  }
};

export const mockAdminUser: User = mockUsers.admin;

export const mockRequest = (overrides: Partial<AuthenticatedRequest> = {}): AuthenticatedRequest => ({
  ...overrides,
  user: overrides.user || mockAdminUser,
} as AuthenticatedRequest);

export const mockResponse = (): jest.Mocked<Response> => {
  const res: any = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  res.send = jest.fn().mockReturnValue(res);
  return res;
};

export const mockNext = jest.fn() as jest.MockedFunction<NextFunction>;