// The achievement list route is public (optionalAuth). Anonymous callers must
// only ever see APPROVED achievements; status filtering (PENDING/REJECTED) is
// limited to authenticated users.
import { Response } from 'express';
import { describe, it, expect, beforeEach } from '@jest/globals';
import { prismaMock } from '../setup';
import { listAllAchievements } from '../../controllers/achievements.controller';
import { mockResponse, mockNext } from '../test-utils';

describe('achievements.controller > listAllAchievements (public access)', () => {
  beforeEach(() => {
    prismaMock.achievement.findMany.mockResolvedValue([] as never);
  });

  it('forces APPROVED for anonymous callers even if status=PENDING is requested', async () => {
    const req: any = { query: { status: 'PENDING' } }; // no req.user

    await listAllAchievements(req, mockResponse() as unknown as Response, mockNext);

    const where = (prismaMock.achievement.findMany.mock.calls[0][0] as any).where;
    expect(where.status).toBe('APPROVED');
  });

  it('honors the status filter for authenticated callers', async () => {
    const req: any = { query: { status: 'PENDING' }, user: { id: 'u1' } };

    await listAllAchievements(req, mockResponse() as unknown as Response, mockNext);

    const where = (prismaMock.achievement.findMany.mock.calls[0][0] as any).where;
    expect(where.status).toBe('PENDING');
  });
});
