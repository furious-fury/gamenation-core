// Regression test for the logout bug: logout used to revoke the access JWT
// pulled from the Authorization header instead of the DB-backed refresh token,
// which never matched a row (and threw). It must revoke the refresh token from
// the request body.
import { Response } from 'express';
import { describe, it, expect, beforeEach, jest } from '@jest/globals';

// Mock the tokens module before importing the controller so we can assert
// exactly which token logout tries to revoke.
jest.mock('../../utils/tokens', () => ({
  generateAccessToken: jest.fn(() => 'access'),
  generateRefreshToken: jest.fn(async () => 'refresh'),
  verifyRefreshToken: jest.fn(),
  revokeRefreshToken: jest.fn(async () => true),
  revokeAllUserRefreshTokens: jest.fn(async () => ({ count: 1 })),
}));

import { logout } from '../../controllers/auth.controller';
import { revokeRefreshToken } from '../../utils/tokens';
import { mockResponse, mockNext } from '../test-utils';

describe('auth.controller > logout', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('revokes the refresh token from the body, not the access token from the header', async () => {
    const req: any = {
      headers: { authorization: 'Bearer access-jwt-token' },
      body: { refreshToken: 'refresh-token-123' },
      user: { id: 'user-1' },
    };
    const res = mockResponse();

    await logout(req, res as unknown as Response, mockNext);

    expect(revokeRefreshToken).toHaveBeenCalledTimes(1);
    expect(revokeRefreshToken).toHaveBeenCalledWith('refresh-token-123');
    // Must never revoke the access token carried in the Authorization header.
    expect(revokeRefreshToken).not.toHaveBeenCalledWith('access-jwt-token');
    expect(res.status).toHaveBeenCalledWith(200);
    expect(mockNext).not.toHaveBeenCalled();
  });

  it('returns 400 when no refresh token is provided', async () => {
    const req: any = { headers: {}, body: {}, user: { id: 'user-1' } };
    const res = mockResponse();

    await logout(req, res as unknown as Response, mockNext);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(revokeRefreshToken).not.toHaveBeenCalled();
  });
});
