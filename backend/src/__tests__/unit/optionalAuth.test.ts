// optionalAuth populates req.user when a valid token is present but never
// rejects the request — anonymous callers proceed with no user.
import { Response } from 'express';
import jwt from 'jsonwebtoken';
import { describe, it, expect, beforeEach } from '@jest/globals';
import { optionalAuth } from '../../middlewares/optionalAuth';
import { mockResponse, mockNext } from '../test-utils';

const SECRET = process.env.JWT_SECRET as string;

describe('optionalAuth middleware', () => {
  beforeEach(() => {
    // prismaMock (global.prisma via setup) returns undefined for the blacklist
    // lookup by default, i.e. "not blacklisted".
  });

  it('sets req.user when a valid Bearer token is present', async () => {
    const token = jwt.sign(
      { id: 'u1', email: 'a@b.c', username: 'ann', role: 'PLAYER' },
      SECRET,
      { expiresIn: '1h' }
    );
    const req: any = { headers: { authorization: `Bearer ${token}` } };

    await optionalAuth(req, mockResponse() as unknown as Response, mockNext);

    expect(req.user).toBeDefined();
    expect(req.user.id).toBe('u1');
    expect(mockNext).toHaveBeenCalledTimes(1);
  });

  it('proceeds with no user when no Authorization header is present', async () => {
    const req: any = { headers: {} };

    await optionalAuth(req, mockResponse() as unknown as Response, mockNext);

    expect(req.user).toBeUndefined();
    expect(mockNext).toHaveBeenCalledTimes(1);
  });

  it('proceeds with no user (never rejects) when the token is invalid', async () => {
    const req: any = { headers: { authorization: 'Bearer not-a-real-jwt' } };
    const res = mockResponse();

    await optionalAuth(req, res as unknown as Response, mockNext);

    expect(req.user).toBeUndefined();
    expect(res.status).not.toHaveBeenCalled(); // no 401 — it's optional
    expect(mockNext).toHaveBeenCalledTimes(1);
  });
});
