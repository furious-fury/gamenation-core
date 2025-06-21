import { Request, Response, NextFunction } from 'express';
import { prismaMock } from '../setup';
import { mockUsers, mockRequest, mockResponse, mockNext } from '../test-utils';
import { requireAdmin, requireStrictAdmin } from '../../middlewares/admin.middleware';
import { Role } from '@prisma/client';
import { describe, it, expect, beforeEach, jest } from '@jest/globals';

// Define AuthRequest interface with all required user properties
interface AuthRequest extends Request {
  user?: {
    id: string;
    email: string;
    username: string;
    role: Role;
  };
}

describe('Admin Middleware', () => {
  let req: AuthRequest;
  let res: Response;
  let next: NextFunction;
  let jsonMock: jest.Mock;
  let statusMock: jest.Mock;

  // Helper function to create a properly typed mock user with all required fields
  const createMockUser = (user: { 
    id: string; 
    email: string; 
    username: string; 
    role: Role;
    password?: string;
  }) => ({
    ...user,
    password: user.password || '$2b$10$examplehashedpassword', // Default hashed password
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  beforeEach(() => {
    jest.clearAllMocks();
    
    jsonMock = jest.fn().mockReturnThis();
    statusMock = jest.fn().mockReturnValue({ json: jsonMock });
    
    // Create a properly typed request with a default user
    req = {
      ...mockRequest(),
      user: {
        id: 'user-1',
        email: 'test@example.com',
        username: 'testuser',
        role: 'PLAYER' as Role
      }
    } as AuthRequest;
    
    res = { status: statusMock } as any;
    next = mockNext;
  });

  describe('requireAdmin', () => {
    it('should call next() for admin user', async () => {
      // Mock Prisma to return an admin user with all required fields including password
      prismaMock.user.findUnique.mockResolvedValue(createMockUser({
        ...mockUsers.admin,
        email: 'admin@test.com',
        username: 'admin',
        role: 'ADMIN',
        password: '$2b$10$examplehashedpassword'
      }));

      req.user = {
        id: mockUsers.admin.id,
        email: 'admin@test.com',
        username: 'admin',
        role: 'ADMIN' as Role
      };

      await requireAdmin(req, res, next);

      expect(next).toHaveBeenCalled();
      expect(statusMock).not.toHaveBeenCalled();
    });

    it('should call next() for moderator user', async () => {
      // Mock Prisma to return a moderator user with all required fields including password
      prismaMock.user.findUnique.mockResolvedValue(createMockUser({
        ...mockUsers.moderator,
        email: 'moderator@test.com',
        username: 'moderator',
        role: 'MODERATOR',
        password: '$2b$10$examplehashedpassword'
      }));

      req.user = {
        id: mockUsers.moderator.id,
        email: 'moderator@test.com',
        username: 'moderator',
        role: 'MODERATOR' as Role
      };

      await requireAdmin(req, res, next);

      expect(next).toHaveBeenCalled();
      expect(statusMock).not.toHaveBeenCalled();
    });

    it('should return 401 if user is not authenticated', async () => {
      req.user = undefined;

      await requireAdmin(req, res, next);

      expect(statusMock).toHaveBeenCalledWith(401);
      expect(jsonMock).toHaveBeenCalledWith({ message: 'Authentication required' });
      expect(next).not.toHaveBeenCalled();
    });

    it('should return 403 for non-admin/non-moderator user', async () => {
      // Mock Prisma to return a regular user with all required fields including password
      prismaMock.user.findUnique.mockResolvedValue(createMockUser({
        ...mockUsers.user,
        email: 'user@test.com',
        username: 'regularuser',
        role: 'PLAYER',
        password: '$2b$10$examplehashedpassword'
      }));

      req.user = {
        id: mockUsers.user.id,
        email: 'user@test.com',
        username: 'regularuser',
        role: 'PLAYER' as Role
      };

      await requireAdmin(req, res, next);

      expect(statusMock).toHaveBeenCalledWith(403);
      expect(jsonMock).toHaveBeenCalledWith({ message: 'Admin or moderator access required' });
      expect(next).not.toHaveBeenCalled();
    });

    it('should return 401 if user not found in database', async () => {
      prismaMock.user.findUnique.mockResolvedValue(null);
      req.user = {
        id: 'non-existent-user',
        email: 'nonexistent@test.com',
        username: 'nonexistent',
        role: 'PLAYER' as Role
      };

      await requireAdmin(req, res, next);

      expect(statusMock).toHaveBeenCalledWith(401);
      expect(jsonMock).toHaveBeenCalledWith({ message: 'User not found' });
      expect(next).not.toHaveBeenCalled();
    });
  });

  describe('requireStrictAdmin', () => {
    it('should call next() for admin user', async () => {
      // Mock Prisma to return an admin user with all required fields including password
      prismaMock.user.findUnique.mockResolvedValue(createMockUser({
        ...mockUsers.admin,
        email: 'admin@test.com',
        username: 'admin',
        role: 'ADMIN',
        password: '$2b$10$examplehashedpassword'
      }));

      req.user = {
        id: mockUsers.admin.id,
        email: 'admin@test.com',
        username: 'admin',
        role: 'ADMIN' as Role
      };

      await requireStrictAdmin(req, res, next);

      expect(next).toHaveBeenCalled();
      expect(statusMock).not.toHaveBeenCalled();
    });

    it('should return 403 for moderator user', async () => {
      // Mock Prisma to return a moderator user with all required fields including password
      prismaMock.user.findUnique.mockResolvedValue(createMockUser({
        ...mockUsers.moderator,
        email: 'moderator@test.com',
        username: 'moderator',
        role: 'MODERATOR',
        password: '$2b$10$examplehashedpassword'
      }));

      req.user = {
        id: mockUsers.moderator.id,
        email: 'moderator@test.com',
        username: 'moderator',
        role: 'MODERATOR' as Role
      };

      await requireStrictAdmin(req, res, next);

      expect(statusMock).toHaveBeenCalledWith(403);
      expect(jsonMock).toHaveBeenCalledWith({ message: 'Admin access required' });
      expect(next).not.toHaveBeenCalled();
    });

    it('should return 401 if user is not authenticated', async () => {
      req.user = undefined;

      await requireStrictAdmin(req, res, next);

      expect(statusMock).toHaveBeenCalledWith(401);
      expect(jsonMock).toHaveBeenCalledWith({ message: 'Authentication required' });
      expect(next).not.toHaveBeenCalled();
    });

    it('should return 403 for non-admin user', async () => {
      // Mock Prisma to return a regular user with all required fields including password
      prismaMock.user.findUnique.mockResolvedValue(createMockUser({
        ...mockUsers.user,
        email: 'user@test.com',
        username: 'regularuser',
        role: 'PLAYER',
        password: '$2b$10$examplehashedpassword'
      }));

      req.user = {
        id: mockUsers.user.id,
        email: 'user@test.com',
        username: 'regularuser',
        role: 'PLAYER' as Role
      };

      await requireStrictAdmin(req, res, next);

      expect(statusMock).toHaveBeenCalledWith(403);
      expect(jsonMock).toHaveBeenCalledWith({ message: 'Admin access required' });
      expect(next).not.toHaveBeenCalled();
    });
  });
});
