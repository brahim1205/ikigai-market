export interface Order {
  id: string;
  user_id: string;
  total: number;
  status: string;
  created_at: string;
  updated_at: string;
  user?: {
    email: string;
    full_name: string;
  };
  items?: OrderItem[];
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: number;
  product_name: string;
  quantity: number;
  price: number;
  total: number;
}

export const mockOrders: Order[] = [
  {
    id: 'ORD-001',
    user_id: '1',
    total: 15200,
    status: 'delivered',
    created_at: '2024-01-20T10:30:00Z',
    updated_at: '2024-01-22T14:00:00Z',
    user: {
      email: 'jean.dupont@example.com',
      full_name: 'Jean Dupont'
    },
    items: [
      {
        id: 'ITEM-001',
        order_id: 'ORD-001',
        product_id: 1,
        product_name: 'Bananes Bio',
        quantity: 2,
        price: 2500,
        total: 5000
      },
      {
        id: 'ITEM-002',
        order_id: 'ORD-001',
        product_id: 3,
        product_name: 'Poulet Fermier',
        quantity: 1,
        price: 8500,
        total: 8500
      },
      {
        id: 'ITEM-003',
        order_id: 'ORD-001',
        product_id: 5,
        product_name: 'Pain Complet Bio',
        quantity: 1,
        price: 1200,
        total: 1200
      }
    ]
  },
  {
    id: 'ORD-002',
    user_id: '2',
    total: 7800,
    status: 'pending',
    created_at: '2024-01-25T16:45:00Z',
    updated_at: '2024-01-25T16:45:00Z',
    user: {
      email: 'marie.martin@example.com',
      full_name: 'Marie Martin'
    },
    items: [
      {
        id: 'ITEM-004',
        order_id: 'ORD-002',
        product_id: 2,
        product_name: 'Tomates Cerises',
        quantity: 1,
        price: 1800,
        total: 1800
      },
      {
        id: 'ITEM-005',
        order_id: 'ORD-002',
        product_id: 4,
        product_name: 'Fromage de Chèvre',
        quantity: 1,
        price: 4200,
        total: 4200
      },
      {
        id: 'ITEM-006',
        order_id: 'ORD-002',
        product_id: 6,
        product_name: 'Jus d\'Orange Pressé',
        quantity: 1,
        price: 3500,
        total: 3500
      }
    ]
  },
  {
    id: 'ORD-003',
    user_id: '1',
    total: 21000,
    status: 'shipped',
    created_at: '2024-01-28T09:15:00Z',
    updated_at: '2024-01-29T11:30:00Z',
    user: {
      email: 'jean.dupont@example.com',
      full_name: 'Jean Dupont'
    },
    items: [
      {
        id: 'ITEM-007',
        order_id: 'ORD-003',
        product_id: 7,
        product_name: 'Saumon Frais',
        quantity: 1,
        price: 12500,
        total: 12500
      },
      {
        id: 'ITEM-008',
        order_id: 'ORD-003',
        product_id: 8,
        product_name: 'Lait d\'Amande Bio',
        quantity: 2,
        price: 2800,
        total: 5600
      }
    ]
  }
];