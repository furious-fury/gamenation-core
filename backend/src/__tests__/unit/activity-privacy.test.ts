// The audit log is a security record (logins, logouts, admin actions). Public
// routes must not expose it: the public profile drops recentActivity, and the
// activity route is limited to the account owner and admins.
import express, { Request, Response, NextFunction } from 'express';
import request from 'supertest';
import { describe, it, expect, beforeEach, jest } from '@jest/globals';

jest.mock('../../middlewares/requireAuth', () => ({
  requireAuth: (req: Request, res: Response, next: NextFunction) => {
    const id = req.headers['x-test-user'];
    if (!id) return void res.status(401).json({ message: 'Authentication required' });
    (req as any).user = { id, role: req.headers['x-test-role'] ?? 'PLAYER' };
    next();
  },
}));

import { prismaMock } from '../setup';
import { PlayerService } from '../../services/player.service';
import playerRoutes from '../../routes/player.routes';

const app = express().use(express.json()).use('/players', playerRoutes);

type Row = { id: string; username?: string; role?: string };
const users = (rows: Row[]) =>
  prismaMock.user.findUnique.mockImplementation(((args: any) =>
    Promise.resolve(
      rows.find((r) => (args.where.id ? r.id === args.where.id : r.username === args.where.username)) ??
        null
    )) as any);

describe('GET /players/:username (public profile)', () => {
  it('does not return the audit-log activity', async () => {
    users([{ id: 'p1', username: 'ace' }]);
    jest.spyOn(PlayerService, 'getPlayerProfile').mockResolvedValue({
      id: 'p1',
      username: 'ace',
      email: 'ace@example.com',
      recentActivity: [{ id: 'a1', action: 'LOGIN', entityType: 'User', entityId: 'p1', timestamp: new Date() }],
    } as any);

    const res = await request(app).get('/players/ace');

    expect(res.status).toBe(200);
    expect(res.body).not.toHaveProperty('recentActivity');
    expect(res.body).not.toHaveProperty('email');
    expect(res.body.username).toBe('ace');
  });
});

describe('GET /players/:username/activity', () => {
  beforeEach(() => {
    prismaMock.auditLog.findMany.mockResolvedValue([] as never);
    prismaMock.auditLog.count.mockResolvedValue(0 as never);
  });

  it('rejects anonymous callers', async () => {
    users([{ id: 'p1', username: 'ace' }]);
    const res = await request(app).get('/players/ace/activity');
    expect(res.status).toBe(401);
    expect(prismaMock.auditLog.findMany).not.toHaveBeenCalled();
  });

  it('rejects another player', async () => {
    users([
      { id: 'p1', username: 'ace', role: 'PLAYER' },
      { id: 'p2', username: 'bob', role: 'PLAYER' },
    ]);
    const res = await request(app).get('/players/ace/activity').set('x-test-user', 'p2');
    expect(res.status).toBe(403);
    expect(prismaMock.auditLog.findMany).not.toHaveBeenCalled();
  });

  it('lets the owner read their own activity', async () => {
    users([{ id: 'p1', username: 'ace', role: 'PLAYER' }]);
    const res = await request(app).get('/players/ace/activity').set('x-test-user', 'p1');
    expect(res.status).toBe(200);
  });

  it('lets an admin read it, using the current role', async () => {
    users([
      { id: 'p1', username: 'ace', role: 'PLAYER' },
      { id: 'adm', username: 'adm', role: 'ADMIN' },
    ]);
    const res = await request(app)
      .get('/players/ace/activity')
      .set('x-test-user', 'adm')
      .set('x-test-role', 'PLAYER'); // stale token role; the DB says ADMIN
    expect(res.status).toBe(200);
  });

  it('rejects a demoted admin whose token still says ADMIN', async () => {
    users([
      { id: 'p1', username: 'ace', role: 'PLAYER' },
      { id: 'old', username: 'old', role: 'PLAYER' },
    ]);
    const res = await request(app)
      .get('/players/ace/activity')
      .set('x-test-user', 'old')
      .set('x-test-role', 'ADMIN');
    expect(res.status).toBe(403);
  });
});
