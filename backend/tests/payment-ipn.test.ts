/// <reference types="jest" />

import { createHash, createHmac } from 'crypto';

process.env.PAYTECH_API_KEY = 'test-api-key';
process.env.PAYTECH_SECRET_KEY = 'test-api-secret';

const mockGetOrderById = jest.fn();
const mockUpdatePaymentStatus = jest.fn();

jest.mock('../src/api/v1/services/orderService', () => ({
  OrderService: jest.fn().mockImplementation(() => ({
    getOrderById: mockGetOrderById,
    updatePaymentStatus: mockUpdatePaymentStatus,
  })),
}));

// eslint-disable-next-line import/first
import { PayTechService } from '../src/core/services/payTechService';
// eslint-disable-next-line import/first
import { PaymentController } from '../src/api/v1/controllers/paymentController';

const sha256 = (v: string) => createHash('sha256').update(v).digest('hex');

const buildIpn = (overrides: Record<string, unknown> = {}): Record<string, any> => ({
  type_event: 'sale_complete',
  token: 'tok_123',
  ref_command: 'CMD-order-1-1700000000',
  item_price: '15000',
  custom_field: JSON.stringify({ order_id: 'order-1', user_id: 'user-1' }),
  api_key_sha256: sha256('test-api-key'),
  api_secret_sha256: sha256('test-api-secret'),
  ...overrides,
});

const mockRes = () => {
  const res: any = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

describe('PayTechService.verifyIpn', () => {
  const service = new PayTechService();

  it('accepte une IPN authentifiée par les hash SHA256 des clés', () => {
    expect(service.verifyIpn(buildIpn())).toBe(true);
  });

  it('accepte une IPN authentifiée par hmac_compute', () => {
    const ipn = buildIpn({ api_key_sha256: undefined, api_secret_sha256: undefined });
    ipn.hmac_compute = createHmac('sha256', 'test-api-secret')
      .update(`15000|${ipn.ref_command}|test-api-key`)
      .digest('hex');
    expect(service.verifyIpn(ipn)).toBe(true);
  });

  it('rejette une IPN avec de mauvais hash', () => {
    expect(service.verifyIpn(buildIpn({ api_secret_sha256: sha256('autre') }))).toBe(false);
  });

  it('rejette une IPN sans aucune preuve d’authenticité', () => {
    expect(
      service.verifyIpn(buildIpn({ api_key_sha256: undefined, api_secret_sha256: undefined }))
    ).toBe(false);
  });

  it('décode custom_field en JSON brut ou en base64', () => {
    const json = JSON.stringify({ order_id: 'abc' });
    expect(service.parseCustomField(json).order_id).toBe('abc');
    expect(service.parseCustomField(Buffer.from(json).toString('base64')).order_id).toBe('abc');
  });
});

describe('PaymentController.handleCallback', () => {
  const controller = new PaymentController();

  beforeEach(() => {
    mockGetOrderById.mockResolvedValue({
      data: { id: 'order-1', total: '15000.00', payment_reference: 'tok_123' },
    });
    mockUpdatePaymentStatus.mockResolvedValue({});
  });

  it('marque la commande payée sur une IPN valide', async () => {
    const res = mockRes();
    await controller.handleCallback({ body: buildIpn(), ip: '1.2.3.4' } as any, res);

    expect(mockUpdatePaymentStatus).toHaveBeenCalledWith(
      'order-1',
      'completed',
      'tok_123',
      'CMD-order-1-1700000000'
    );
    expect(res.json).toHaveBeenCalledWith({ success: true });
  });

  it('rejette une IPN falsifiée sans toucher à la commande', async () => {
    const res = mockRes();
    await controller.handleCallback(
      { body: buildIpn({ api_key_sha256: 'faux' }), ip: '1.2.3.4' } as any,
      res
    );

    expect(res.status).toHaveBeenCalledWith(401);
    expect(mockUpdatePaymentStatus).not.toHaveBeenCalled();
  });

  it('ignore une IPN dont le montant ne correspond pas au total', async () => {
    const res = mockRes();
    await controller.handleCallback({ body: buildIpn({ item_price: '100' }), ip: 'x' } as any, res);

    expect(mockUpdatePaymentStatus).not.toHaveBeenCalled();
  });

  it('ignore une IPN dont le token ne correspond pas à la commande', async () => {
    const res = mockRes();
    await controller.handleCallback({ body: buildIpn({ token: 'autre' }), ip: 'x' } as any, res);

    expect(mockUpdatePaymentStatus).not.toHaveBeenCalled();
  });

  it('transmet une annulation', async () => {
    const res = mockRes();
    await controller.handleCallback(
      { body: buildIpn({ type_event: 'sale_canceled' }), ip: 'x' } as any,
      res
    );

    expect(mockUpdatePaymentStatus).toHaveBeenCalledWith(
      'order-1',
      'cancelled',
      'tok_123',
      'CMD-order-1-1700000000'
    );
  });
});
