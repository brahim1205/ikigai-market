/// <reference types="jest" />

import request from 'supertest';
import jwt from 'jsonwebtoken';
import app from '../src/app';
import { prisma } from '../src/core/prisma/client';
import redisService from '../src/core/services/redisService';
import { config } from '../src/core/config';
import { randomUUID } from 'crypto';

const testId = randomUUID().substring(0, 8);
const adminPhone = `+22178123${String(Math.floor(Math.random() * 9000) + 1000)}`;
const subscriberEmail = `newsletter-${testId}@example.com`;

const generateToken = (userId: string, role: string): string => {
  return jwt.sign({ userId, role }, config.jwt.accessTokenSecret, { expiresIn: '1h' });
};
const describeIntegration =
  process.env.RUN_INTEGRATION_TESTS === 'true' ? describe : describe.skip;

describeIntegration('Newsletter API Integration Tests', () => {
  let adminToken: string;

  beforeAll(async () => {
    const adminUser = await prisma.user.create({
      data: {
        id: `newsletter-admin-${testId}`,
        phone: adminPhone,
        full_name: 'Newsletter Admin',
        email: `newsletter-admin-${testId}@test.com`,
        role: 'admin',
        password: 'hashedpassword',
      },
    });

    adminToken = generateToken(adminUser.id, 'admin');
  });

  afterAll(async () => {
    await prisma.newsletterSubscriber.deleteMany({
      where: {
        email: {
          startsWith: `newsletter-${testId}`,
        },
      },
    });

    await prisma.refreshToken.deleteMany({
      where: {
        user_id: {
          startsWith: 'newsletter-admin-',
        },
      },
    });

    await prisma.user.deleteMany({
      where: {
        id: {
          startsWith: 'newsletter-admin-',
        },
      },
    });

    await redisService.disconnect();
    await prisma.$disconnect();
  });

  it('rejects an invalid newsletter email', async () => {
    const response = await request(app).post('/api/v1/newsletter/subscribe').send({
      email: 'invalid-email',
      source: 'home_popup',
    });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
  });

  it('subscribes and upserts a newsletter subscriber', async () => {
    const firstResponse = await request(app).post('/api/v1/newsletter/subscribe').send({
      email: subscriberEmail,
      source: 'home_popup',
    });

    expect(firstResponse.status).toBe(201);
    expect(firstResponse.body.success).toBe(true);
    expect(firstResponse.body.data.email).toBe(subscriberEmail);

    const secondResponse = await request(app).post('/api/v1/newsletter/subscribe').send({
      email: subscriberEmail,
      source: 'exit_intent',
    });

    expect(secondResponse.status).toBe(201);
    expect(secondResponse.body.success).toBe(true);

    const subscriber = await prisma.newsletterSubscriber.findUnique({
      where: { email: subscriberEmail },
    });

    expect(subscriber).not.toBeNull();
    expect(subscriber?.source).toBe('exit_intent');
    expect(subscriber?.is_active).toBe(true);
  });

  it('allows an admin to list newsletter subscribers', async () => {
    const response = await request(app)
      .get('/api/v1/newsletter/subscribers?status=active')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(Array.isArray(response.body.data.subscribers)).toBe(true);
    expect(
      response.body.data.subscribers.some(
        (subscriber: { email: string }) => subscriber.email === subscriberEmail
      )
    ).toBe(true);
  });
});
