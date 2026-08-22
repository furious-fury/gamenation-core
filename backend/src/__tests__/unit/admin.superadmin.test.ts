// SUPER_ADMIN authorization: only a super admin may appoint/modify admins or
// delete an admin; super admin accounts are never deletable via the API; and
// SUPER_ADMIN passes the strict-admin guard.
import { Response } from 'express';
import { describe, it, expect, beforeEach, jest } from '@jest/globals';

// deleteUser sends a notification email on success — stub it so no real SMTP.
jest.mock('../../services/email.service', () => ({
  sendAccountDeletionEmail: jest.fn(async () => undefined),
}));

import { prismaMock } from '../setup';
import { updateUserRole, deleteUser } from '../../controllers/admin.controller';
import { requireStrictAdmin } from '../../middlewares/admin.middleware';
import { mockResponse, mockNext } from '../test-utils';

const asRole = (role: string, extra: Record<string, unknown> = {}) =>
  ({ user: { id: 'caller', role }, body: {}, params: {}, ...extra } as any);

describe('updateUserRole (super-admin gating)', () => {
  beforeEach(() => {
    prismaMock.user.update.mockResolvedValue({ id: 't', role: 'ADMIN' } as never);
    prismaMock.user.count.mockResolvedValue(5 as never);
  });

  it('blocks a regular admin from promoting a user to ADMIN', async () => {
    prismaMock.user.findUnique.mockResolvedValue({ id: 't', role: 'PLAYER' } as never);
    const res = mockResponse();
    await updateUserRole(
      asRole('ADMIN', { body: { role: 'ADMIN' }, params: { id: 't' } }),
      res as unknown as Response,
      mockNext
    );
    expect(res.status).toHaveBeenCalledWith(403);
    expect(prismaMock.user.update).not.toHaveBeenCalled();
  });

  it('lets a super admin promote a user to ADMIN', async () => {
    prismaMock.user.findUnique.mockResolvedValue({ id: 't', role: 'PLAYER' } as never);
    const res = mockResponse();
    await updateUserRole(
      asRole('SUPER_ADMIN', { body: { role: 'ADMIN' }, params: { id: 't' } }),
      res as unknown as Response,
      mockNext
    );
    expect(prismaMock.user.update).toHaveBeenCalledTimes(1);
  });

  it('lets a regular admin change a non-elevated role (PLAYER -> MODERATOR)', async () => {
    prismaMock.user.findUnique.mockResolvedValue({ id: 't', role: 'PLAYER' } as never);
    const res = mockResponse();
    await updateUserRole(
      asRole('ADMIN', { body: { role: 'MODERATOR' }, params: { id: 't' } }),
      res as unknown as Response,
      mockNext
    );
    expect(prismaMock.user.update).toHaveBeenCalledTimes(1);
  });

  it('blocks a regular admin from modifying an existing admin', async () => {
    prismaMock.user.findUnique.mockResolvedValue({ id: 't', role: 'ADMIN' } as never);
    const res = mockResponse();
    await updateUserRole(
      asRole('ADMIN', { body: { role: 'MODERATOR' }, params: { id: 't' } }),
      res as unknown as Response,
      mockNext
    );
    expect(res.status).toHaveBeenCalledWith(403);
    expect(prismaMock.user.update).not.toHaveBeenCalled();
  });
});

describe('deleteUser (super-admin rules)', () => {
  beforeEach(() => {
    prismaMock.user.delete.mockResolvedValue({} as never);
  });

  it('never deletes a super admin account', async () => {
    prismaMock.user.findUnique.mockResolvedValue({ email: 'x@y.z', role: 'SUPER_ADMIN' } as never);
    const res = mockResponse();
    await deleteUser(
      asRole('SUPER_ADMIN', { params: { id: 'target' } }),
      res as unknown as Response,
      mockNext
    );
    expect(res.status).toHaveBeenCalledWith(403);
    expect(prismaMock.user.delete).not.toHaveBeenCalled();
  });

  it('blocks a regular admin from deleting an admin', async () => {
    prismaMock.user.findUnique.mockResolvedValue({ email: 'x@y.z', role: 'ADMIN' } as never);
    const res = mockResponse();
    await deleteUser(
      asRole('ADMIN', { params: { id: 'target' } }),
      res as unknown as Response,
      mockNext
    );
    expect(res.status).toHaveBeenCalledWith(403);
    expect(prismaMock.user.delete).not.toHaveBeenCalled();
  });

  it('lets a super admin delete an admin', async () => {
    prismaMock.user.findUnique.mockResolvedValue({ email: 'x@y.z', role: 'ADMIN' } as never);
    const res = mockResponse();
    await deleteUser(
      asRole('SUPER_ADMIN', { params: { id: 'target' } }),
      res as unknown as Response,
      mockNext
    );
    expect(res.status).not.toHaveBeenCalledWith(403);
    expect(prismaMock.user.delete).toHaveBeenCalled();
  });
});

describe('requireStrictAdmin allows SUPER_ADMIN', () => {
  it('calls next and refreshes the role for a super admin', async () => {
    prismaMock.user.findUnique.mockResolvedValue({ role: 'SUPER_ADMIN', status: 'ACTIVE' } as never);
    const req: any = { user: { id: 'caller', role: 'ADMIN' } }; // stale JWT role
    const next = jest.fn();
    await requireStrictAdmin(req, mockResponse() as unknown as Response, next);
    expect(next).toHaveBeenCalledTimes(1);
    expect(req.user.role).toBe('SUPER_ADMIN'); // refreshed from DB
  });
});
