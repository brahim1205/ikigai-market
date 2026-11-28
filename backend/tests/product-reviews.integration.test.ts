/// <reference types="jest" />

import request from 'supertest';
import jwt from 'jsonwebtoken';
import app from '../src/app';
import { prisma } from '../src/core/prisma/client';
import redisService from '../src/core/services/redisService';
import { config } from '../src/core/config';
import { randomUUID } from 'crypto';

const testId = randomUUID().substring(0, 8);
const clientPhone = `+22179123${String(Math.floor(Math.random() * 9000) + 1000)}`;

const generateToken = (userId: string, role: string): string => {
  return jwt.sign({ userId, role }, config.jwt.accessTokenSecret, { expiresIn: '1h' });
};
const describeIntegration =
  process.env.RUN_INTEGRATION_TESTS === 'true' ? describe : describe.skip;

describeIntegration('Product Reviews API Integration Tests', () => {
  let clientToken: string;
  let clientUserId: string;
  let productId: number;
  let categoryId: number;
  let reviewId: string | null = null;
  let orderId: string;

  beforeAll(async () => {
    const clientUser = await prisma.user.create({
      data: {
        id: `review-client-${testId}`,
        phone: clientPhone,
        full_name: 'Review Client',
        email: `review-client-${testId}@test.com`,
        role: 'client',
        password: 'hashedpassword',
      },
    });

    clientUserId = clientUser.id;
    clientToken = generateToken(clientUser.id, 'client');

    const category = await prisma.category.create({
      data: {
        name: `Review Category ${testId}`,
        slug: `review-category-${testId}`,
        description: 'Category for review tests',
        icon: 'Panier',
        color: 'from-green-500 to-green-600',
        display_order: 1,
        is_active: true,
      },
    });

    categoryId = category.id;

    const product = await prisma.product.create({
      data: {
        name: `Review Product ${testId}`,
        description: 'A product used for review integration tests',
        price: 24.99,
        category_id: category.id,
        unit: 'pièce',
        stock: 100,
        is_active: true,
      },
    });

    productId = product.id;
    orderId = `review-order-${testId}`;

    await prisma.order.create({
      data: {
        id: orderId,
        user_id: clientUser.id,
        total: 24.99,
        status: 'delivered',
        payment_method: 'cash_on_delivery',
        payment_status: 'completed',
        delivery_fee: 0,
        delivery_address: 'Dakar',
        is_active: true,
        order_items: {
          create: [
            {
              id: `review-order-item-${testId}`,
              product_id: product.id,
              product_name: product.name,
              quantity: 1,
              price: 24.99,
              total: 24.99,
            },
          ],
        },
      },
    });
  });

  afterAll(async () => {
    await prisma.productReview.deleteMany({
      where: {
        user_id: {
          startsWith: 'review-client-',
        },
      },
    });

    await prisma.orderItem.deleteMany({
      where: {
        order_id: orderId,
      },
    });

    await prisma.order.deleteMany({
      where: {
        id: orderId,
      },
    });

    await prisma.product.deleteMany({
      where: {
        id: productId,
      },
    });

    await prisma.category.deleteMany({
      where: {
        id: categoryId,
      },
    });

    await prisma.refreshToken.deleteMany({
      where: {
        user_id: {
          startsWith: 'review-client-',
        },
      },
    });

    await prisma.user.deleteMany({
      where: {
        id: {
          startsWith: 'review-client-',
        },
      },
    });

    await redisService.disconnect();
    await prisma.$disconnect();
  });

  it('creates a verified review for a delivered order', async () => {
    const response = await request(app)
      .post(`/api/v1/products/${productId}/reviews`)
      .set('Authorization', `Bearer ${clientToken}`)
      .send({
        rating: 5,
        title: 'Excellent produit',
        comment: 'Produit excellent, très frais et livraison impeccable.',
      });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.data.rating).toBe(5);
    expect(response.body.data.is_verified).toBe(true);

    reviewId = response.body.data.id;
  });

  it('updates an existing review instead of creating a duplicate', async () => {
    const response = await request(app)
      .post(`/api/v1/products/${productId}/reviews`)
      .set('Authorization', `Bearer ${clientToken}`)
      .send({
        rating: 4,
        title: 'Très bon produit',
        comment: 'Toujours très bon, je confirme mon avis après un deuxième achat.',
      });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.id).toBe(reviewId);
    expect(response.body.data.rating).toBe(4);

    const totalReviews = await prisma.productReview.count({
      where: {
        product_id: productId,
        user_id: clientUserId,
      },
    });

    expect(totalReviews).toBe(1);
  });

  it('returns the product reviews on the public endpoint', async () => {
    const response = await request(app).get(`/api/v1/products/public/${productId}/reviews`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(Array.isArray(response.body.data)).toBe(true);
    expect(response.body.data[0]).toMatchObject({
      id: reviewId,
      rating: 4,
      is_verified: true,
      customer_name: 'Review Client',
    });
  });
});
