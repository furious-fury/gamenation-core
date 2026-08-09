// Regression test for the event-creation bug: createEvent built the Prisma
// payload without gameId, which is a required relation on Event. The clause was
// a TypeScript error and would fail at runtime. createEvent must require and
// persist gameId.
import { Response } from 'express';
import { describe, it, expect, beforeEach } from '@jest/globals';
import { prismaMock } from '../setup';
import { createEvent } from '../../controllers/event.controller';
import { mockResponse, mockNext } from '../test-utils';

describe('event.controller > createEvent', () => {
  beforeEach(() => {
    prismaMock.event.create.mockResolvedValue({ id: 'evt-1' } as never);
  });

  it('creates the event with the required gameId', async () => {
    const req: any = {
      user: { id: 'user-1' },
      body: { name: 'Grand Finals', startDate: '2026-01-01', gameId: 'game-1' },
    };
    const res = mockResponse();

    await createEvent(req, res as unknown as Response, mockNext);

    expect(prismaMock.event.create).toHaveBeenCalledTimes(1);
    const data = (prismaMock.event.create.mock.calls[0][0] as any).data;
    expect(data.gameId).toBe('game-1');
    expect(data.userId).toBe('user-1');
    expect(res.status).toHaveBeenCalledWith(201);
  });

  it('returns 400 when gameId is missing', async () => {
    const req: any = {
      user: { id: 'user-1' },
      body: { name: 'No Game', startDate: '2026-01-01' },
    };
    const res = mockResponse();

    await createEvent(req, res as unknown as Response, mockNext);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(prismaMock.event.create).not.toHaveBeenCalled();
  });
});
