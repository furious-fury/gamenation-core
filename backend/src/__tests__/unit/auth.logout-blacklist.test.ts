// Regression test for bug 1.3: logoutWithBlacklist blacklisted the access token
// for a hardcoded 7 days, though the token itself lives ~1h. It must blacklist
// only until the token's own expiry (derived from the `exp` claim).
import { Response } from 'express';
import jwt from 'jsonwebtoken';
import { describe, it, expect, beforeEach } from '@jest/globals';
import { prismaMock } from '../setup';
import { logoutWithBlacklist } from '../../controllers/auth.controller';
import { mockResponse, mockNext } from '../test-utils';

const SECRET = process.env.JWT_SECRET as string;

describe('auth.controller > logoutWithBlacklist (blacklist TTL)', () => {
  beforeEach(() => {
    prismaMock.blacklistedToken.create.mockResolvedValue({} as never);
    prismaMock.refreshToken.updateMany.mockResolvedValue({ count: 0 } as never);
  });

  it('blacklists the access token until its ~1h expiry, not 7 days', async () => {
    const token = jwt.sign({ id: 'u1' }, SECRET, { expiresIn: '1h' });
    const req: any = {
      user: { id: 'u1' },
      headers: { authorization: `Bearer ${token}` },
    };

    await logoutWithBlacklist(req, mockResponse() as unknown as Response, mockNext);

    expect(prismaMock.blacklistedToken.create).toHaveBeenCalledTimes(1);
    const data = (prismaMock.blacklistedToken.create.mock.calls[0][0] as any).data;
    const ttlMs = new Date(data.expiresAt).getTime() - Date.now();

    // ~1h; the old code used 7 days (~168h).
    expect(ttlMs).toBeGreaterThan(0);
    expect(ttlMs).toBeLessThan(2 * 60 * 60 * 1000);
  });
});
