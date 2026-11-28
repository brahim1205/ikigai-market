/// <reference types="jest" />

const mockTx = {
  order: { updateMany: jest.fn(), update: jest.fn() },
  orderItem: { findMany: jest.fn() },
  product: { updateMany: jest.fn(), findUnique: jest.fn() },
};

jest.mock('../src/core/prisma/client', () => ({
  prisma: {
    $transaction: jest.fn((fn: (tx: typeof mockTx) => unknown) => fn(mockTx)),
  },
}));

const mockFindById = jest.fn();
const mockRepoUpdatePaymentStatus = jest.fn();

jest.mock('../src/api/v1/repositories/orderRepository', () => ({
  OrderRepository: jest.fn().mockImplementation(() => ({
    findById: mockFindById,
    updatePaymentStatus: mockRepoUpdatePaymentStatus,
  })),
}));

const mockNotifyPayment = jest.fn();
const mockNotifyStock = jest.fn();

jest.mock('../src/api/v1/services/notificationService', () => ({
  NotificationService: {
    notifyPaymentSuccess: (...args: unknown[]) => mockNotifyPayment(...args),
    notifyStockAlert: (...args: unknown[]) => mockNotifyStock(...args),
    notifyNewOrder: jest.fn(),
  },
}));

// eslint-disable-next-line import/first
import { OrderService } from '../src/api/v1/services/orderService';

const baseOrder = {
  id: 'order-1',
  status: 'pending',
  payment_status: 'processing',
  payment_method: 'wave',
  total: '15000.00',
};

describe('OrderService.updatePaymentStatus', () => {
  const service = new OrderService();

  beforeEach(() => {
    mockFindById.mockResolvedValue(baseOrder);
    mockTx.orderItem.findMany.mockResolvedValue([
      { product_id: 1, quantity: 2, product_name: 'Riz' },
    ]);
    mockTx.product.findUnique.mockResolvedValue({ stock: 5 });
  });

  it('décrémente le stock une seule fois lors du passage à completed', async () => {
    mockTx.order.updateMany.mockResolvedValue({ count: 1 });
    mockTx.product.updateMany.mockResolvedValue({ count: 1 });

    await service.updatePaymentStatus('order-1', 'completed', 'tok', 'ref');

    expect(mockTx.product.updateMany).toHaveBeenCalledWith({
      where: { id: 1, stock: { gte: 2 } },
      data: { stock: { decrement: 2 } },
    });
    expect(mockTx.order.update).toHaveBeenCalledWith({
      where: { id: 'order-1' },
      data: { status: 'processing' },
    });
    expect(mockNotifyPayment).toHaveBeenCalledTimes(1);
  });

  it('ne redécrémente pas le stock si la commande est déjà payée (callback rejoué)', async () => {
    mockTx.order.updateMany.mockResolvedValue({ count: 0 });

    await service.updatePaymentStatus('order-1', 'completed', 'tok', 'ref');

    expect(mockTx.product.updateMany).not.toHaveBeenCalled();
    expect(mockNotifyPayment).not.toHaveBeenCalled();
  });

  it('alerte l’admin au lieu de passer le stock en négatif', async () => {
    mockTx.order.updateMany.mockResolvedValue({ count: 1 });
    mockTx.product.updateMany.mockResolvedValueOnce({ count: 0 }).mockResolvedValue({ count: 1 });

    await service.updatePaymentStatus('order-1', 'completed');

    expect(mockNotifyStock).toHaveBeenCalledWith(
      expect.stringContaining('stock insuffisant'),
      [{ name: 'Riz' }]
    );
  });

  it('ne fait pas régresser une commande payée vers failed', async () => {
    mockFindById.mockResolvedValue({ ...baseOrder, payment_status: 'completed' });

    await service.updatePaymentStatus('order-1', 'failed');

    expect(mockRepoUpdatePaymentStatus).not.toHaveBeenCalled();
  });
});

describe('OrderService frais de livraison', () => {
  const service = new OrderService() as any;
  const fee = (data: Record<string, unknown>) =>
    Number(service.calculateOrderDeliveryFee({ user_id: 'u', cart_items: [], ...data }));

  it('utilise la zone explicite même si l’adresse libre ne la mentionne pas', () => {
    expect(fee({ delivery_option: true, delivery_zone: 'guediawaye', delivery_address: 'Villa 123' })).toBe(1000);
  });

  it('privilégie la zone explicite sur une autre zone citée dans l’adresse', () => {
    expect(
      fee({ delivery_option: true, delivery_zone: 'rufisque', delivery_address: 'près de pikine' })
    ).toBe(3000);
    expect(
      fee({ delivery_option: true, delivery_zone: 'guediawaye', delivery_address: 'près de pikine' })
    ).toBe(1000);
  });

  it("retombe sur l'adresse puis le tarif par défaut sans zone connue", () => {
    expect(fee({ delivery_option: true, delivery_address: 'Pikine Icotaf' })).toBe(1500);
    expect(fee({ delivery_option: true, delivery_zone: 'autre', delivery_address: 'Thiès' })).toBe(3000);
  });

  it('est gratuit en retrait magasin', () => {
    expect(fee({ delivery_option: false, delivery_zone: 'diamniadio' })).toBe(0);
  });
});
