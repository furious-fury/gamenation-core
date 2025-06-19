import { Request, Response, NextFunction } from 'express';
import { prismaMock } from './setup';
import { mockUsers, mockRequest, mockResponse, mockNext } from './test-utils';
import { requireAdmin, requireStrictAdmin } from '../middlewares/admin.middleware';

describe('Admin Middleware', () => {
  let req: Partial<Request>;
  let res: Partial<Response>;
  let next: NextFunction;
  let jsonMock: jest.Mock;
  let statusMock: jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();
    
    jsonMock = jest.fn().mockReturnThis();
    statusMock = jest.fn().mockReturnValue({ json: jsonMock });
    
    req = mockRequest();
    res = { status: statusMock } as any;
    next = mockNext;
  });

  describe('requireAdmin', () => {
    it('should call next() for admin user', async () => {
      // Mock Prisma to return an admin user
      prismaMock.user.findUnique.mockResolvedValue({
        ...mockUsers.admin,
        role: 'ADMIN',
      });

      req.user = { id: mockUsers.admin.id } as any;

      await requireAdmin(req as Request, res as Response, next);

      expect(next).toHaveBeenCalled();
      expect(statusMock).not.toHaveBeenCalled();
    });

    it('should call next() for moderator user', async () => {
      // Mock Prisma to return a moderator user
      prismaMock.user.findUnique.mockResolvedValue({
        ...mockUsers.moderator,
        role: 'MODERATOR',
      });

      req.user = { id: mockUsers.moderator.id } as any;

      await requireAdmin(req as Request, res as Response, next);

      expect(next).toHaveBeenCalled();
      expect(statusMock).not.toHaveBeenCalled();
    });

    it('should return 401 if user is not authenticated', async () => {
      req.user = undefined;

      await requireAdmin(req as Request, res as Response, next);

      expect(statusMock).toHaveBeenCalledWith(401);
      expect(jsonMock).toHaveBeenCalledWith({ message: 'Authentication required' });
      expect(next).not.toHaveBeenCalled();
    });

    it('should return 403 for non-admin/non-moderator user', async () => {
      // Mock Prisma to return a regular user
      prismaMock.user.findUnique.mockResolvedValue({
        ...mockUsers.user,
        role: 'PLAYER',
      });

      req.user = { id: mockUsers.user.id } as any;

      await requireAdmin(req as Request, res as Response, next);

      expect(statusMock).toHaveBeenCalledWith(403);
      expect(jsonMock).toHaveBeenCalledWith({ message: 'Admin or moderator access required' });
      expect(next).not.toHaveBeenCalled();
    });

    it('should return 401 if user not found in database', async () => {
      prismaMock.user.findUnique.mockResolvedValue(null);
      req.user = { id: 'non-existent-user' } as any;

      await requireAdmin(req as Request, res as Response, next);

      expect(statusMock).toHaveBeenCalledWith(401);
      expect(jsonMock).toHaveBeenCalledWith({ message: 'User not found' });
      expect(next).not.toHaveBeenCalled();
    });
  });

  describe('requireStrictAdmin', () => {
    it('should call next() for admin user', async () => {
      // Mock Prisma to return an admin user
      prismaMock.user.findUnique.mockResolvedValue({
        ...mockUsers.admin,
        role: 'ADMIN',
      });

      req.user = { id: mockUsers.admin.id } as any;

      await requireStrictAdmin(req as Request, res as Response, next);

      expect(next).toHaveBeenCalled();
      expect(statusMock).not.toHaveBeenCalled();
    });

    it('should return 403 for moderator user', async () => {
      // Mock Prisma to return a moderator user
      prismaMock.user.findUnique.mockResolvedValue({
        ...mockUsers.moderator,
        role: 'MODERATOR',
      });

      req.user = { id: mockUsers.moderator.id } as any;

      await requireStrictAdmin(req as Request, res as Response, next);

      expect(statusMock).toHaveBeenCalledWith(403);
      expect(jsonMock).toHaveBeenCalledWith({ message: 'Admin access required' });
      expect(next).not.toHaveBeenCalled();
    });

    it('should return 401 if user is not authenticated', async () => {
      req.user = undefined;

      await requireStrictAdmin(req as Request, res as Response, next);

      expect(statusMock).toHaveBeenCalledWith(401);
      expect(jsonMock).toHaveBeenCalledWith({ message: 'Authentication required' });
      expect(next).not.toHaveBeenCalled();
    });

    it('should return 403 for non-admin user', async () => {
      // Mock Prisma to return a regular user
      prismaMock.user.findUnique.mockResolvedValue({
        ...mockUsers.user,
        role: 'PLAYER',
      });

      req.user = { id: mockUsers.user.id } as any;

      await requireStrictAdmin(req as Request, res as Response, next);

      expect(statusMock).toHaveBeenCalledWith(403);
      expect(jsonMock).toHaveBeenCalledWith({ message: 'Admin access required' });
      expect(next).not.toHaveBeenCalled();
    });
  });
});
