// Regression test for the achievement game filter: `game` is a relation to the
// Game model, but listAchievements filtered it as a scalar
// (`game: { contains }`), which is type-invalid and never matches. It must
// filter via the related Game.title.
//
// The service reads the shared Prisma singleton (src/lib/prisma), which resolves
// to the mockDeep client set up in ../setup during tests.
import { describe, it, expect, beforeEach } from '@jest/globals';
import { prismaMock } from '../setup';
import { listAchievements } from '../../services/achievement.service';

describe('achievement.service > listAchievements', () => {
  beforeEach(() => {
    prismaMock.achievement.findMany.mockResolvedValue([] as never);
  });

  it('filters by game through the related Game.title, not a scalar contains', async () => {
    await listAchievements({ game: 'Valorant' });

    expect(prismaMock.achievement.findMany).toHaveBeenCalledTimes(1);
    const where = (prismaMock.achievement.findMany.mock.calls[0][0] as any).where;
    expect(where.game).toEqual({ title: { contains: 'Valorant', mode: 'insensitive' } });
    // The old, invalid scalar shape must be gone.
    expect(where.game).not.toHaveProperty('contains');
  });

  it('omits the game filter entirely when no game is provided', async () => {
    await listAchievements({});

    expect(prismaMock.achievement.findMany).toHaveBeenCalledTimes(1);
    const where = (prismaMock.achievement.findMany.mock.calls[0][0] as any).where;
    expect(where).not.toHaveProperty('game');
    expect(where.status).toBe('APPROVED');
  });
});
