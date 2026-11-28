/// <reference types="jest" />

import jwt from 'jsonwebtoken';
import type { Request, Response } from 'express';
import { config } from '../src/core/config';
import { authenticate } from '../src/core/middlewares/auth';
import { redactSensitiveUrl } from '../src/core/utils/correlation';

const generateToken = (userId: string, role: string): string => {
  return jwt.sign({ userId, role }, config.jwt.accessTokenSecret, { expiresIn: '1h' });
};

describe('Security hardening', () => {
  it('rejects access tokens passed through query strings', async () => {
    const token = generateToken('security-test-user', 'client');
    const req = {
      headers: {},
      cookies: {},
      query: { token },
      method: 'GET',
    } as unknown as Request;
    const res = {} as Response;
    const next = jest.fn();

    authenticate(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(next.mock.calls[0][0].statusCode).toBe(401);
    expect(next.mock.calls[0][0].message).toContain('query string');
  });

  it('redacts sensitive query parameters before request URLs are logged', () => {
    const redacted = redactSensitiveUrl(
      '/api/v1/wishlist?token=secret-token&refresh_token=secret-refresh&page=1'
    );

    expect(redacted).toBe(
      '/api/v1/wishlist?token=%5BREDACTED%5D&refresh_token=%5BREDACTED%5D&page=1'
    );
    expect(redacted).not.toContain('secret-token');
    expect(redacted).not.toContain('secret-refresh');
  });

  it('rejects mutating cookie-authenticated requests without CSRF token', async () => {
    const token = generateToken('security-test-user', 'client');
    const req = {
      headers: {},
      cookies: { accessToken: token },
      query: {},
      method: 'POST',
    } as unknown as Request;
    const json = jest.fn();
    const status = jest.fn(() => ({ json }));
    const res = { status } as unknown as Response;
    const next = jest.fn();

    authenticate(req, res, next);

    expect(status).toHaveBeenCalledWith(403);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        code: 'CSRF_INVALID_TOKEN',
      })
    );
    expect(next).not.toHaveBeenCalled();
  });
});

describe('Refresh de session', () => {
  it('accepte une requête de refresh sans corps (token lu depuis le cookie httpOnly)', () => {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { validateRequest } = require('../src/core/middlewares/validation');
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { refreshTokenSchema } = require('../src/api/v1/validators/authValidators');
    const next = jest.fn();
    validateRequest(refreshTokenSchema)({ body: undefined } as any, {} as any, next);
    expect(next).toHaveBeenCalledWith();
  });
});
