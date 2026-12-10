// Profile updates must only send real User columns to user.update. Social
// links live in their own table (one row per platform), so they are written
// there: a URL upserts the platform's row and an empty string removes it.
import { Prisma } from '@prisma/client';
import { describe, it, expect, beforeEach } from '@jest/globals';
import { prismaMock } from '../setup';
import { PlayerController } from '../../controllers/player.controller';
import { playerUpdateSchema } from '../../validators/player.validator';
import { mockResponse } from '../test-utils';

const me = (body: object) => ({ user: { id: 'u1', role: 'PLAYER' }, params: {}, body } as any);

describe('player update schema', () => {
  it('accepts only real User columns, plus socials', () => {
    const columns = Object.values(Prisma.UserScalarFieldEnum) as string[];
    const fields = Object.keys(playerUpdateSchema.shape).filter((f) => f !== 'socials');
    expect(fields.filter((f) => !columns.includes(f))).toEqual([]);
  });
});

describe('PATCH /players/me (updateMyProfile)', () => {
  beforeEach(() => {
    prismaMock.user.update.mockResolvedValue({ id: 'u1' } as never);
    prismaMock.social.upsert.mockResolvedValue({} as never);
    prismaMock.social.deleteMany.mockResolvedValue({ count: 1 } as never);
  });

  it('saves displayName on the user row', async () => {
    await PlayerController.updateMyProfile(me({ displayName: 'Ace' }), mockResponse());
    const data = (prismaMock.user.update.mock.calls[0][0] as any).data;
    expect(data.displayName).toBe('Ace');
  });

  it('writes socials to the Social table, never to user.update', async () => {
    await PlayerController.updateMyProfile(
      me({ bio: 'hi', socials: { twitch: 'https://twitch.tv/ace' } }),
      mockResponse()
    );
    const data = (prismaMock.user.update.mock.calls[0][0] as any).data;
    expect(data).not.toHaveProperty('socials');
    expect(data.bio).toBe('hi');
    expect(prismaMock.social.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId_platform: { userId: 'u1', platform: 'twitch' } },
        create: { userId: 'u1', platform: 'twitch', url: 'https://twitch.tv/ace' },
        update: { url: 'https://twitch.tv/ace' },
      })
    );
  });

  it('removes a social link when it is sent as an empty string', async () => {
    await PlayerController.updateMyProfile(me({ socials: { twitter: '' } }), mockResponse());
    expect(prismaMock.social.deleteMany).toHaveBeenCalledWith({
      where: { userId: 'u1', platform: 'twitter' },
    });
    expect(prismaMock.social.upsert).not.toHaveBeenCalled();
  });

  it('returns 200 with the saved profile, not a 500', async () => {
    const res = mockResponse();
    await PlayerController.updateMyProfile(me({ socials: { youtube: 'https://youtube.com/@ace' } }), res);
    expect(res.status).not.toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ id: 'u1' });
  });
});
