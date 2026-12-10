// Regression tests for the bug batch found during the backend cleanup.
import express, { Request, Response, NextFunction } from 'express';
import request from 'supertest';
import { z } from 'zod';
import { describe, it, expect, beforeEach, jest } from '@jest/globals';

import { prismaMock } from '../setup';
import { submitAchievement } from '../../controllers/achievements.controller';
import { PlayerController } from '../../controllers/player.controller';
import { updateAchievement } from '../../controllers/admin.controller';
import { errorHandler } from '../../middlewares/errorHandler';
import { audit } from '../../middlewares/audit.middleware';
import { AuditService } from '../../services/audit.service';
import playerRoutes from '../../routes/player.routes';
import { TooManyRequests } from '../../utils/errors';
import { mockResponse, mockNext } from '../test-utils';

const GAME = '11111111-1111-4111-8111-111111111111';
const CATEGORY = '22222222-2222-4222-8222-222222222222';
const OTHER_USER = '33333333-3333-4333-8333-333333333333';

// Answer user lookups by id or username, so caller and target can differ.
type Row = { id: string; username?: string; role?: string };
const users = (rows: Row[]) =>
  prismaMock.user.findUnique.mockImplementation(((args: any) =>
    Promise.resolve(
      rows.find((r) => (args.where.id ? r.id === args.where.id : r.username === args.where.username)) ??
        null
    )) as any);

describe('1. achievement submission', () => {
  beforeEach(() => {
    prismaMock.achievement.create.mockResolvedValue({ id: 'a1' } as never);
  });

  const body = { title: 'Ace run', description: 'Won five rounds alone', gameId: GAME, categoryId: CATEGORY };

  it('records the signed-in player, ignoring any userId in the body', async () => {
    const req = { user: { id: 'me' }, body: { ...body, userId: OTHER_USER } } as any;
    await submitAchievement(req, mockResponse() as any, mockNext);
    const data = (prismaMock.achievement.create.mock.calls[0][0] as any).data;
    expect(data.userId).toBe('me');
  });

  it('does not require a userId in the body', async () => {
    const res = mockResponse();
    await submitAchievement({ user: { id: 'me' }, body } as any, res as any, mockNext);
    expect(prismaMock.achievement.create).toHaveBeenCalledTimes(1);
    expect(res.status).toHaveBeenCalledWith(201);
  });
});

describe('2. public player achievements', () => {
  beforeEach(() => {
    prismaMock.achievement.findMany.mockResolvedValue([] as never);
    prismaMock.achievement.count.mockResolvedValue(0 as never);
  });

  const call = (query: object, user?: object) =>
    ({ params: { username: 'ace' }, query, user } as any);
  const whereOf = () => (prismaMock.achievement.findMany.mock.calls[0][0] as any).where;

  it('shows only approved achievements to the public by default', async () => {
    users([{ id: 'p1', username: 'ace' }]);
    await PlayerController.getPlayerAchievements(call({}), mockResponse() as any);
    expect(whereOf().status).toBe('APPROVED');
  });

  it('ignores a status filter from the public', async () => {
    users([{ id: 'p1', username: 'ace' }]);
    await PlayerController.getPlayerAchievements(call({ status: 'PENDING' }), mockResponse() as any);
    expect(whereOf().status).toBe('APPROVED');
  });

  it('lets the owner filter their own achievements by status', async () => {
    users([{ id: 'p1', username: 'ace', role: 'PLAYER' }]);
    await PlayerController.getPlayerAchievements(
      call({ status: 'PENDING' }, { id: 'p1', role: 'PLAYER' }),
      mockResponse() as any
    );
    expect(whereOf().status).toBe('PENDING');
  });

  it('rejects an invalid status with 400 instead of a database error', async () => {
    users([{ id: 'p1', username: 'ace' }]);
    // express.json() matches the real app, where req.body is {} on a GET.
    const app = express().use(express.json()).use('/players', playerRoutes);
    const res = await request(app).get('/players/ace/achievements?status=FOO');
    expect(res.status).toBe(400);
    expect(prismaMock.achievement.findMany).not.toHaveBeenCalled();
  });
});

describe('3. error handler status codes', () => {
  const run = (err: unknown) => {
    const res = mockResponse();
    errorHandler(err as any, {} as Request, res as unknown as Response, (() => {}) as NextFunction);
    return res;
  };

  it('returns 429 for a rate-limit error', () => {
    expect(run(new TooManyRequests('slow down')).status).toHaveBeenCalledWith(429);
  });

  it('returns 400 with field errors for a validation error', () => {
    const zodError = z.object({ title: z.string() }).safeParse({}).error;
    const res = run(zodError);
    expect(res.status).toHaveBeenCalledWith(400);
    const body = (res.json as any).mock.calls[0][0];
    expect(body.errors[0].field).toBe('title');
  });

  it('still returns 500 for an unknown error', () => {
    expect(run(new Error('boom')).status).toHaveBeenCalledWith(500);
  });
});

describe('4. admin achievement update', () => {
  beforeEach(() => {
    prismaMock.achievement.findUnique.mockResolvedValue({ id: 'a1' } as never);
    prismaMock.achievement.update.mockResolvedValue({ id: 'a1' } as never);
  });

  const call = (body: object) => ({ params: { id: 'a1' }, body, user: { id: 'admin' } } as any);

  it('never writes columns that do not exist', async () => {
    await updateAchievement(call({ title: 'New title', game: 'Valorant', evidenceUrl: 'https://x.y' }), mockResponse() as any);
    const data = (prismaMock.achievement.update.mock.calls[0][0] as any).data;
    expect(data).not.toHaveProperty('game');
    expect(data).not.toHaveProperty('evidenceUrl');
    expect(data.title).toBe('New title');
  });

  it('updates the game through gameId after checking it exists', async () => {
    prismaMock.game.findUnique.mockResolvedValue({ id: GAME } as never);
    await updateAchievement(call({ gameId: GAME }), mockResponse() as any);
    const data = (prismaMock.achievement.update.mock.calls[0][0] as any).data;
    expect(data.gameId).toBe(GAME);
  });

  it('rejects an invalid status with 400', async () => {
    const res = mockResponse();
    await updateAchievement(call({ status: 'WINNER' }), res as any);
    expect(res.status).toHaveBeenCalledWith(400);
    expect(prismaMock.achievement.update).not.toHaveBeenCalled();
  });
});

describe('5. audit writer', () => {
  it('logs after an async handler responds, with its status and data', async () => {
    const spy = jest.spyOn(AuditService, 'logFromRequest').mockResolvedValue(null);
    const app = express();
    app.post(
      '/games',
      audit({ action: 'CREATE', entityType: 'Game' }),
      async (_req, res) => {
        await new Promise((r) => setTimeout(r, 20));
        res.status(201).json({ data: { id: 'g1' } });
      }
    );

    await request(app).post('/games');
    await new Promise((r) => setImmediate(r));

    expect(spy).toHaveBeenCalledTimes(1);
    const [, action, entityType, , data] = spy.mock.calls[0] as any[];
    expect(action).toBe('CREATE');
    expect(entityType).toBe('Game');
    expect(data.newData).toEqual({ id: 'g1' });
    spy.mockRestore();
  });

  it('does not log a failed request', async () => {
    const spy = jest.spyOn(AuditService, 'logFromRequest').mockResolvedValue(null);
    const app = express();
    app.post('/games', audit({ action: 'CREATE', entityType: 'Game' }), async (_req, res) => {
      await new Promise((r) => setTimeout(r, 20));
      res.status(400).json({ message: 'bad' });
    });

    await request(app).post('/games');
    await new Promise((r) => setImmediate(r));

    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
  });
});
