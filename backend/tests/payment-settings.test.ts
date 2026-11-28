/// <reference types="jest" />

import express from 'express';
import request from 'supertest';

const mockFindFirst = jest.fn();
jest.mock('../src/core/prisma/client', () => ({
  prisma: { adminSettings: { findFirst: (...args: unknown[]) => mockFindFirst(...args) } },
}));

// eslint-disable-next-line import/first
import paymentSettingsRoutes from '../src/api/v1/routes/paymentSettingsRoutes';

const app = express().use('/payment-settings', paymentSettingsRoutes);

describe('GET /payment-settings (public)', () => {
  it("n'expose jamais les clés stockées dans le réglage", async () => {
    mockFindFirst.mockResolvedValue({
      value: JSON.stringify({
        stripeEnabled: true,
        stripeSecretKey: 'sk_live_SECRET',
        waveEnabled: false,
      }),
    });

    const res = await request(app).get('/payment-settings');

    expect(JSON.stringify(res.body)).not.toContain('sk_live_SECRET');
    expect(res.body.data.settings).toEqual({
      orangeMoneyEnabled: true,
      waveEnabled: false,
      cashEnabled: true,
    });
  });

  it('ne propose que des méthodes acceptées par la création de commande', async () => {
    mockFindFirst.mockResolvedValue({ value: JSON.stringify({ stripeEnabled: true, paypalEnabled: true }) });

    const res = await request(app).get('/payment-settings');
    const ids = res.body.data.methods.map((m: { id: string }) => m.id);

    expect(ids).toEqual(['orange_money', 'wave', 'cash_on_delivery']);
  });
});
