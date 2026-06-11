/// <reference types="jest" />

import request from 'supertest';
import jwt from 'jsonwebtoken';
import app from '../src/app';
import { config } from '../src/core/config';
import { redactSensitiveUrl } from '../src/core/utils/correlation';

const generateToken = (userId: string, role: string): string => {
  return jwt.sign({ userId, role }, config.jwt.accessTokenSecret, { expiresIn: '1h' });
};

describe('Security hardening', () => {
  it('rejects access tokens passed through query strings', async () => {
    const token = generateToken('security-test-user', 'client');

    const response = await request(app).get(`/api/v1/wishlist?token=${token}`);

    expect(response.status).toBe(401);
    expect(response.body.message).toContain('query string');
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

    const response = await request(app)
      .post('/api/v1/wishlist')
      .set('Cookie', [`accessToken=${token}`])
      .send({ product_id: 1 });

    expect(response.status).toBe(403);
    expect(response.body.code).toBe('CSRF_INVALID_TOKEN');
  });
});
