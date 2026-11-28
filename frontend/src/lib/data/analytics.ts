export interface AnalyticsData {
  totalRevenue: number;
  totalOrders: number;
  totalCustomers: number;
  averageOrderValue: number;
  monthlyRevenue: Array<{
    month: string;
    revenue: number;
    orders: number;
  }>;
  topProducts: Array<{
    id: number;
    name: string;
    sales: number;
    revenue: number;
  }>;
  customerStats: {
    newCustomers: number;
    returningCustomers: number;
    averageSpent: number;
  };
}

export const mockAnalytics: AnalyticsData = {
  totalRevenue: 125000,
  totalOrders: 45,
  totalCustomers: 32,
  averageOrderValue: 2778,
  monthlyRevenue: [
    { month: 'Janvier', revenue: 25000, orders: 12 },
    { month: 'Février', revenue: 32000, orders: 15 },
    { month: 'Mars', revenue: 28000, orders: 11 },
    { month: 'Avril', revenue: 40000, orders: 7 }
  ],
  topProducts: [
    { id: 1, name: 'Bananes Bio', sales: 25, revenue: 62500 },
    { id: 3, name: 'Poulet Fermier', sales: 8, revenue: 68000 },
    { id: 7, name: 'Saumon Frais', sales: 5, revenue: 62500 },
    { id: 4, name: 'Fromage de Chèvre', sales: 6, revenue: 25200 },
    { id: 2, name: 'Tomates Cerises', sales: 12, revenue: 21600 }
  ],
  customerStats: {
    newCustomers: 8,
    returningCustomers: 24,
    averageSpent: 3906
  }
};