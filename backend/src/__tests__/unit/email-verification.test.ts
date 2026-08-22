// Email verification: the gating middleware blocks unverified users, and the
// verify/resend handlers behave correctly (including no account enumeration).
import { Response } from 'express';
import { describe, it, expect, beforeEach, jest } from '@jest/globals';

jest.mock('../../services/email.service', () => ({
  sendVerificationEmail: jest.fn(async () => undefined),
  sendPasswordResetEmail: jest.fn(async () => undefined),
}));
jest.mock('../../utils/emailVerification', () => ({
  createEmailVerificationToken: jest.fn(async () => ({ token: 'tok', expiresAt: new Date() })),
  verifyEmailToken: jest.fn(),
  markEmailVerificationTokenUsed: jest.fn(async () => undefined),
}));

import { prismaMock } from '../setup';
import { verifyEmail, resendVerification } from '../../controllers/auth.controller';
import { requireVerifiedEmail } from '../../middlewares/requireVerifiedEmail';
import { verifyEmailToken, createEmailVerificationToken } from '../../utils/emailVerification';
import { sendVerificationEmail } from '../../services/email.service';
import { mockResponse, mockNext } from '../test-utils';

describe('requireVerifiedEmail middleware', () => {
  it('blocks an unverified user with 403', async () => {
    prismaMock.user.findUnique.mockResolvedValue({ emailVerified: false } as never);
    const req: any = { user: { id: 'u1' } };
    const res = mockResponse();
    const next = jest.fn();
    await requireVerifiedEmail(req, res as unknown as Response, next);
    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });

  it('allows a verified user through', async () => {
    prismaMock.user.findUnique.mockResolvedValue({ emailVerified: true } as never);
    const req: any = { user: { id: 'u1' } };
    const next = jest.fn();
    await requireVerifiedEmail(req, mockResponse() as unknown as Response, next);
    expect(next).toHaveBeenCalledTimes(1);
  });

  it('returns 401 when unauthenticated', async () => {
    const res = mockResponse();
    const next = jest.fn();
    await requireVerifiedEmail({} as any, res as unknown as Response, next);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });
});

describe('verifyEmail handler', () => {
  beforeEach(() => {
    prismaMock.user.update.mockResolvedValue({} as never);
  });

  it('marks the user verified for a valid token', async () => {
    jest.mocked(verifyEmailToken).mockResolvedValue({ id: 'u1' } as never);
    const res = mockResponse();
    await verifyEmail({ body: { token: 'good' } } as any, res as unknown as Response, mockNext);
    expect(prismaMock.user.update).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'u1' }, data: { emailVerified: true } })
    );
    expect(res.status).toHaveBeenCalledWith(200);
  });

  it('returns 400 for an invalid or expired token', async () => {
    jest.mocked(verifyEmailToken).mockResolvedValue(null as never);
    const res = mockResponse();
    await verifyEmail({ body: { token: 'bad' } } as any, res as unknown as Response, mockNext);
    expect(res.status).toHaveBeenCalledWith(400);
    expect(prismaMock.user.update).not.toHaveBeenCalled();
  });
});

describe('resendVerification handler', () => {
  it('sends for an existing unverified account, with a generic 200 response', async () => {
    prismaMock.user.findFirst.mockResolvedValue({ id: 'u1', email: 'user@example.com', emailVerified: false } as never);
    const res = mockResponse();
    await resendVerification({ body: { email: 'user@example.com' } } as any, res as unknown as Response, mockNext);
    expect(createEmailVerificationToken).toHaveBeenCalledWith('u1');
    expect(sendVerificationEmail).toHaveBeenCalledTimes(1);
    expect(res.status).toHaveBeenCalledWith(200);
  });

  it('does not resend for an already-verified account but still returns 200 (no enumeration)', async () => {
    prismaMock.user.findFirst.mockResolvedValue({ id: 'u1', email: 'user@example.com', emailVerified: true } as never);
    const res = mockResponse();
    await resendVerification({ body: { email: 'user@example.com' } } as any, res as unknown as Response, mockNext);
    expect(sendVerificationEmail).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(200);
  });
});
