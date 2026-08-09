// Regression test for the achievement game filter: `game` is a relation to the
// Game model, but listAchievements filtered it as a scalar
// (`game: { contains }`), which is type-invalid and never matches. It must
// filter via the related Game.title.
import { describe, it, expect, jest, beforeEach } from '@jest/globals';

const findMany = jest.fn(async () => [] as unknown[]);

// Intercept the PrismaClient the service instantiates so we can inspect the
// exact `where` clause it builds.
jest.mock('@prisma/client', () => ({
  PrismaClient: jest.fn(() => ({
    achievement: {
      findMany,
      findUnique: jest.fn(),
      create: jest.fn(),
    },
  })),
}));

import { listAchievements } from '../../services/achievement.service';

describe('achievement.service > listAchievements', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('filters by game through the related Game.title, not a scalar contains', async () => {
    await listAchievements({ game: 'Valorant' });

    expect(findMany).toHaveBeenCalledTimes(1);
    const where = (findMany.mock.calls[0] as any[])[0].where;
    expect(where.game).toEqual({ title: { contains: 'Valorant', mode: 'insensitive' } });
    // The old, invalid scalar shape must be gone.
    expect(where.game).not.toHaveProperty('contains');
  });

  it('omits the game filter entirely when no game is provided', async () => {
    await listAchievements({});

    expect(findMany).toHaveBeenCalledTimes(1);
    const where = (findMany.mock.calls[0] as any[])[0].where;
    expect(where).not.toHaveProperty('game');
    expect(where.status).toBe('APPROVED');
  });
});
