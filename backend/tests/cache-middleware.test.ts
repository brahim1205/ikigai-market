/// <reference types="jest" />

import express from 'express';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { cacheMiddleware } from '../src/core/middlewares/cache';

const buildApp = () => {
  let price = 1000;
  const app = express();
  app.use(cookieParser());
  app.use('/products', cacheMiddleware(60));
  app.get('/products', (_req, res) => {
    res.json({ price });
  });
  app.post('/products/price', (_req, res) => {
    price += 500;
    res.json({ price });
  });
  return app;
};

describe('cacheMiddleware', () => {
  it('rend les lectures anonymes cachables publiquement', async () => {
    const res = await request(buildApp()).get('/products');
    expect(res.headers['cache-control']).toContain('public');
  });

  it('ne met jamais en cache public une requête authentifiée', async () => {
    const res = await request(buildApp()).get('/products').set('Authorization', 'Bearer x');
    expect(res.headers['cache-control']).toBe('private, no-store');

    const resCookie = await request(buildApp()).get('/products').set('Cookie', 'accessToken=x');
    expect(resCookie.headers['cache-control']).toBe('private, no-store');
  });

  it('ne renvoie pas 304 quand les données ont changé', async () => {
    const app = buildApp();
    const first = await request(app).get('/products');
    const etag = first.headers.etag;

    const unchanged = await request(app).get('/products').set('If-None-Match', etag);
    expect(unchanged.status).toBe(304);

    await request(app).post('/products/price');

    const changed = await request(app).get('/products').set('If-None-Match', etag);
    expect(changed.status).toBe(200);
    expect(changed.body.price).toBe(1500);
  });
});
