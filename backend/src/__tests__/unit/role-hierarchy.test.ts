// The role hierarchy must hold on every route, not only on the /admin routes:
// SUPER_ADMIN counts as an admin, only a super admin may manage admin and super
// admin accounts, role changes go through PUT /admin/users/:id/role only, and
// decisions use the caller's current role from the database, not the JWT.
import express, { Request, Response, NextFunction } from 'express';
import request from 'supertest';
import { describe, it, expect, beforeEach, jest } from '@jest/globals';

jest.mock('../../middlewares/requireAuth', () => ({
  requireAuth: (req: Request, _res: Response, next: NextFunction) => {
    const role = req.headers['x-test-role'];
    if (role) (req as any).user = { id: 'caller', role };
    next();
  },
}));

import { prismaMock } from '../setup';
import { PlayerController } from '../../controllers/player.controller';
import { getAllUsers } from '../../controllers/admin.controller';
import softAchievementRoutes from '../../routes/soft-achievement.routes';
import { mockResponse, mockNext } from '../test-utils';

type Row = { id: string; role: string; status?: string };

// Answer user lookups by id, so the caller and the target can differ.
const usersById = (rows: Row[]) =>
  prismaMock.user.findUnique.mockImplementation(((args: any) =>
    Promise.resolve(rows.find((r) => r.id === args.where.id) ?? null)) as any);

const call = (role: string, params: Record<string, string>, body: object = {}) =>
  ({ user: { id: 'caller', role }, params, body } as any);

describe('PATCH /players/:id (updatePlayerProfile)', () => {
  beforeEach(() => {
    prismaMock.user.update.mockResolvedValue({ id: 'target' } as never);
  });

  it('lets a super admin update a player', async () => {
    usersById([{ id: 'target', role: 'PLAYER' }]);
    const res = mockResponse();
    await PlayerController.updatePlayerProfile(call('SUPER_ADMIN', { id: 'target' }, { bio: 'hi' }), res);
    expect(res.status).not.toHaveBeenCalledWith(403);
    expect(prismaMock.user.update).toHaveBeenCalledTimes(1);
  });

  it('lets a super admin update an admin', async () => {
    usersById([{ id: 'target', role: 'ADMIN' }]);
    const res = mockResponse();
    await PlayerController.updatePlayerProfile(call('SUPER_ADMIN', { id: 'target' }, { bio: 'hi' }), res);
    expect(prismaMock.user.update).toHaveBeenCalledTimes(1);
  });

  it('blocks an admin from modifying a super admin', async () => {
    usersById([{ id: 'target', role: 'SUPER_ADMIN' }]);
    const res = mockResponse();
    await PlayerController.updatePlayerProfile(call('ADMIN', { id: 'target' }, { bio: 'x' }), res);
    expect(res.status).toHaveBeenCalledWith(403);
    expect(prismaMock.user.update).not.toHaveBeenCalled();
  });

  it('blocks an admin from modifying another admin', async () => {
    usersById([{ id: 'target', role: 'ADMIN' }]);
    const res = mockResponse();
    await PlayerController.updatePlayerProfile(call('ADMIN', { id: 'target' }, { bio: 'x' }), res);
    expect(res.status).toHaveBeenCalledWith(403);
    expect(prismaMock.user.update).not.toHaveBeenCalled();
  });

  it('never changes a role (role changes go through the admin role endpoint)', async () => {
    usersById([{ id: 'target', role: 'PLAYER' }]);
    const res = mockResponse();
    await PlayerController.updatePlayerProfile(
      call('ADMIN', { id: 'target' }, { role: 'ADMIN', bio: 'x' }),
      res
    );
    const data = (prismaMock.user.update.mock.calls[0][0] as any).data;
    expect(data).not.toHaveProperty('role');
    expect(data.bio).toBe('x');
  });
});

describe('PATCH /players/me (updateMyProfile)', () => {
  beforeEach(() => {
    prismaMock.user.update.mockResolvedValue({ id: 'caller' } as never);
  });

  it('never lets anyone change their own role', async () => {
    const res = mockResponse();
    await PlayerController.updateMyProfile(call('ADMIN', {}, { role: 'SUPER_ADMIN', bio: 'x' }), res);
    const data = (prismaMock.user.update.mock.calls[0][0] as any).data;
    expect(data).not.toHaveProperty('role');
  });

  it('still strips admin-only fields for a player', async () => {
    const res = mockResponse();
    await PlayerController.updateMyProfile(call('PLAYER', {}, { status: 'ACTIVE', bio: 'x' }), res);
    const data = (prismaMock.user.update.mock.calls[0][0] as any).data;
    expect(data).not.toHaveProperty('status');
  });
});

describe('DELETE /players/:userId (deleteUserAccount)', () => {
  beforeEach(() => {
    prismaMock.user.delete.mockResolvedValue({} as never);
  });

  it('blocks an admin from deleting a super admin', async () => {
    usersById([
      { id: 'caller', role: 'ADMIN' },
      { id: 'target', role: 'SUPER_ADMIN' },
    ]);
    const res = mockResponse();
    await PlayerController.deleteUserAccount(call('ADMIN', { userId: 'target' }), res);
    expect(res.status).toHaveBeenCalledWith(403);
    expect(prismaMock.user.delete).not.toHaveBeenCalled();
  });

  it('lets a super admin delete an admin', async () => {
    usersById([
      { id: 'caller', role: 'SUPER_ADMIN' },
      { id: 'target', role: 'ADMIN' },
    ]);
    const res = mockResponse();
    await PlayerController.deleteUserAccount(call('SUPER_ADMIN', { userId: 'target' }), res);
    expect(prismaMock.user.delete).toHaveBeenCalledTimes(1);
  });

  it('uses the current role: a demoted admin cannot delete another user', async () => {
    usersById([
      { id: 'caller', role: 'PLAYER' }, // demoted since the token was issued
      { id: 'target', role: 'PLAYER' },
    ]);
    const res = mockResponse();
    await PlayerController.deleteUserAccount(call('ADMIN', { userId: 'target' }), res);
    expect(res.status).toHaveBeenCalledWith(403);
    expect(prismaMock.user.delete).not.toHaveBeenCalled();
  });

  it('blocks a super admin from deleting their own account', async () => {
    usersById([{ id: 'caller', role: 'SUPER_ADMIN' }]);
    const res = mockResponse();
    await PlayerController.deleteUserAccount(call('SUPER_ADMIN', { userId: 'caller' }), res);
    expect(res.status).toHaveBeenCalledWith(403);
    expect(prismaMock.user.delete).not.toHaveBeenCalled();
  });

  it('still lets a player delete their own account', async () => {
    usersById([{ id: 'caller', role: 'PLAYER' }]);
    const res = mockResponse();
    await PlayerController.deleteUserAccount(call('PLAYER', { userId: 'caller' }), res);
    expect(prismaMock.user.delete).toHaveBeenCalledTimes(1);
  });
});

describe('GET /admin/users (getAllUsers)', () => {
  it('can filter the user list by SUPER_ADMIN', async () => {
    prismaMock.user.findMany.mockResolvedValue([] as never);
    prismaMock.user.count.mockResolvedValue(0 as never);
    await getAllUsers({ query: { role: 'SUPER_ADMIN' } } as any, mockResponse() as any, mockNext);
    const where = (prismaMock.user.findMany.mock.calls[0][0] as any).where;
    expect(where.role).toBe('SUPER_ADMIN');
  });
});

describe('POST /soft-achievements', () => {
  const app = express().use(express.json()).use('/soft', softAchievementRoutes);

  it('lets a super admin create a soft achievement', async () => {
    prismaMock.softAchievement.create.mockResolvedValue({ id: 'sa1' } as never);
    const res = await request(app)
      .post('/soft')
      .set('x-test-role', 'SUPER_ADMIN')
      .send({ title: 'T', startAt: '2027-01-01', endAt: '2027-02-01' });
    expect(res.status).toBe(201);
  });

  it('still blocks a player', async () => {
    const res = await request(app)
      .post('/soft')
      .set('x-test-role', 'PLAYER')
      .send({ title: 'T', startAt: '2027-01-01', endAt: '2027-02-01' });
    expect(res.status).toBe(403);
  });
});
