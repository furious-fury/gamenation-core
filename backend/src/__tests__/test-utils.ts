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
    username: 'adminuser',
    fullName: 'Admin User',
    password: 'hashedpassword',
    status: 'ACTIVE',
    emailVerified: true,
    displayName: null,
    bio: 'Admin bio',
    avatar: 'https://example.com/avatar1.jpg',
    role: 'ADMIN' as Role,
    createdAt: baseDate,
    updatedAt: baseDate,
  },
  moderator: {
    id: 'mod-123',
    email: 'mod@test.com',
    username: 'moduser',
    fullName: 'Moderator User',
    password: 'hashedpassword',
    status: 'ACTIVE',
    emailVerified: true,
    displayName: null,
    bio: 'Moderator bio',
    avatar: 'https://example.com/avatar2.jpg',
    role: 'MODERATOR' as Role,
    createdAt: new Date(baseDate.getTime() + 1000),
    updatedAt: new Date(baseDate.getTime() + 1000),
  },
  user: {
    id: 'user-123',
    email: 'user@test.com',
    username: 'testuser',
    fullName: 'Test User',
    password: 'hashedpassword',
    status: 'ACTIVE',
    emailVerified: true,
    displayName: null,
    bio: 'Test user bio',
    avatar: 'https://example.com/avatar3.jpg',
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