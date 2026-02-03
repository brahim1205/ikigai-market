import promClient from 'prom-client';

// Create a Registry which registers the metrics
// eslint-disable-next-line @typescript-eslint/no-unused-vars
const register = new promClient.Registry();

// Add a default label which is added to all metrics
register.setDefaultLabels({
  app: 'ikigai-market-backend',
});

// Enable the collection of default metrics
promClient.collectDefaultMetrics({ register });

// Create custom metrics
// eslint-disable-next-line @typescript-eslint/no-unused-vars
const httpRequestDuration = new promClient.Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['method', 'route', 'status_code'],
  buckets: [0.1, 0.5, 1, 2, 5, 10],
});

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const httpRequestsTotal = new promClient.Counter({
  name: 'http_requests_total',
  help: 'Total number of HTTP requests',
  labelNames: ['method', 'route', 'status_code'],
});

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const activeConnections = new promClient.Gauge({
  name: 'active_connections',
  help: 'Number of active connections',
});

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const databaseQueryDuration = new promClient.Histogram({
  name: 'database_query_duration_seconds',
  help: 'Duration of database queries in seconds',
  labelNames: ['operation', 'table'],
  buckets: [0.01, 0.05, 0.1, 0.5, 1, 2],
});

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const ordersCreatedTotal = new promClient.Counter({
  name: 'orders_created_total',
  help: 'Total number of orders created',
});

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const productsCreatedTotal = new promClient.Counter({
  name: 'products_created_total',
  help: 'Total number of products created',
});

// Business metrics
// eslint-disable-next-line @typescript-eslint/no-unused-vars
const usersRegisteredTotal = new promClient.Counter({
  name: 'users_registered_total',
  help: 'Total number of users registered',
});

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const ordersCompletedTotal = new promClient.Counter({
  name: 'orders_completed_total',
  help: 'Total number of orders completed',
});

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const paymentsProcessedTotal = new promClient.Counter({
  name: 'payments_processed_total',
  help: 'Total number of payments processed',
  labelNames: ['method', 'status'],
});

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const revenueTotal = new promClient.Counter({
  name: 'revenue_total',
  help: 'Total revenue in XOF',
  labelNames: ['currency'],
});

// Cache metrics
// eslint-disable-next-line @typescript-eslint/no-unused-vars
const cacheHitsTotal = new promClient.Counter({
  name: 'cache_hits_total',
  help: 'Total number of cache hits',
  labelNames: ['cache_type'],
});

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const cacheMissesTotal = new promClient.Counter({
  name: 'cache_misses_total',
  help: 'Total number of cache misses',
  labelNames: ['cache_type'],
});

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const redisConnectionsActive = new promClient.Gauge({
  name: 'redis_connections_active',
  help: 'Number of active Redis connections',
});

// Error metrics
// eslint-disable-next-line @typescript-eslint/no-unused-vars
const applicationErrorsTotal = new promClient.Counter({
  name: 'application_errors_total',
  help: 'Total number of application errors',
  labelNames: ['type', 'status_code'],
});

// Performance metrics
// eslint-disable-next-line @typescript-eslint/no-unused-vars
const responseTimeByEndpoint = new promClient.Histogram({
  name: 'response_time_by_endpoint_seconds',
  help: 'Response time by endpoint in seconds',
  labelNames: ['endpoint', 'method'],
  buckets: [0.1, 0.5, 1, 2, 5, 10, 30],
});

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const databaseConnectionPoolSize = new promClient.Gauge({
  name: 'database_connection_pool_size',
  help: 'Database connection pool size',
});

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const databaseConnectionPoolUsed = new promClient.Gauge({
  name: 'database_connection_pool_used',
  help: 'Number of used database connections',
});

// Security metrics
// eslint-disable-next-line @typescript-eslint/no-unused-vars
const rateLimitExceededTotal = new promClient.Counter({
  name: 'rate_limit_exceeded_total',
  help: 'Total number of rate limit exceeded requests',
  labelNames: ['endpoint'],
});

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const authenticationAttemptsTotal = new promClient.Counter({
  name: 'authentication_attempts_total',
  help: 'Total number of authentication attempts',
  labelNames: ['result'],
});

// Business KPIs
// eslint-disable-next-line @typescript-eslint/no-unused-vars
const averageOrderValue = new promClient.Gauge({
  name: 'average_order_value',
  help: 'Average order value in XOF',
});

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const conversionRate = new promClient.Gauge({
  name: 'conversion_rate',
  help: 'Conversion rate (orders/visitors)',
  labelNames: ['period'],
});

// Métriques business détaillées
// eslint-disable-next-line @typescript-eslint/no-unused-vars
const userRegistrationsBySource = new promClient.Counter({
  name: 'user_registrations_by_source_total',
  help: 'Total user registrations by source',
  labelNames: ['source'],
});

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const productViewsTotal = new promClient.Counter({
  name: 'product_views_total',
  help: 'Total product views',
  labelNames: ['product_id', 'category_id'],
});

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const cartAdditionsTotal = new promClient.Counter({
  name: 'cart_additions_total',
  help: 'Total items added to cart',
  labelNames: ['product_id', 'user_id'],
});

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const cartRemovalsTotal = new promClient.Counter({
  name: 'cart_removals_total',
  help: 'Total items removed from cart',
  labelNames: ['product_id', 'user_id'],
});

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const wishlistAdditionsTotal = new promClient.Counter({
  name: 'wishlist_additions_total',
  help: 'Total items added to wishlist',
  labelNames: ['product_id', 'user_id'],
});

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const searchQueriesTotal = new promClient.Counter({
  name: 'search_queries_total',
  help: 'Total search queries',
  labelNames: ['query', 'has_results'],
});

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const categoryViewsTotal = new promClient.Counter({
  name: 'category_views_total',
  help: 'Total category views',
  labelNames: ['category_id'],
});

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const orderValueDistribution = new promClient.Histogram({
  name: 'order_value_distribution',
  help: 'Distribution of order values',
  labelNames: ['currency'],
  buckets: [1000, 5000, 10000, 25000, 50000, 100000, 250000],
});

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const userSessionDuration = new promClient.Histogram({
  name: 'user_session_duration_seconds',
  help: 'User session duration in seconds',
  buckets: [60, 300, 900, 1800, 3600, 7200, 14400], // 1min to 4h
});

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const productStockLevel = new promClient.Gauge({
  name: 'product_stock_level',
  help: 'Current stock level for products',
  labelNames: ['product_id', 'status'], // low, normal, out
});

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const paymentMethodUsage = new promClient.Counter({
  name: 'payment_method_usage_total',
  help: 'Payment method usage statistics',
  labelNames: ['method', 'status'],
});

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const deliveryTime = new promClient.Histogram({
  name: 'delivery_time_hours',
  help: 'Delivery time in hours',
  labelNames: ['region'],
  buckets: [1, 2, 4, 8, 12, 24, 48, 72],
});

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const customerRetentionRate = new promClient.Gauge({
  name: 'customer_retention_rate',
  help: 'Customer retention rate percentage',
  labelNames: ['period'], // daily, weekly, monthly
});

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const abandonedCartRate = new promClient.Gauge({
  name: 'abandoned_cart_rate',
  help: 'Abandoned cart rate percentage',
});

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const productReturnRate = new promClient.Gauge({
  name: 'product_return_rate',
  help: 'Product return rate percentage',
  labelNames: ['category'],
});

// Register all metrics
register.registerMetric(httpRequestDuration);
register.registerMetric(httpRequestsTotal);
register.registerMetric(activeConnections);
register.registerMetric(databaseQueryDuration);
register.registerMetric(ordersCreatedTotal);
register.registerMetric(productsCreatedTotal);
register.registerMetric(usersRegisteredTotal);
register.registerMetric(ordersCompletedTotal);
register.registerMetric(paymentsProcessedTotal);
register.registerMetric(revenueTotal);
register.registerMetric(cacheHitsTotal);
register.registerMetric(cacheMissesTotal);
register.registerMetric(redisConnectionsActive);
register.registerMetric(applicationErrorsTotal);
register.registerMetric(responseTimeByEndpoint);
register.registerMetric(databaseConnectionPoolSize);
register.registerMetric(databaseConnectionPoolUsed);
register.registerMetric(rateLimitExceededTotal);
register.registerMetric(authenticationAttemptsTotal);
register.registerMetric(averageOrderValue);
register.registerMetric(conversionRate);

// Register business metrics
register.registerMetric(userRegistrationsBySource);
register.registerMetric(productViewsTotal);
register.registerMetric(cartAdditionsTotal);
register.registerMetric(cartRemovalsTotal);
register.registerMetric(wishlistAdditionsTotal);
register.registerMetric(searchQueriesTotal);
register.registerMetric(categoryViewsTotal);
register.registerMetric(orderValueDistribution);
register.registerMetric(userSessionDuration);
register.registerMetric(productStockLevel);
register.registerMetric(paymentMethodUsage);
register.registerMetric(deliveryTime);
register.registerMetric(customerRetentionRate);
register.registerMetric(abandonedCartRate);
register.registerMetric(productReturnRate);

export {
  register,
  httpRequestDuration,
  httpRequestsTotal,
  activeConnections,
  databaseQueryDuration,
  ordersCreatedTotal,
  productsCreatedTotal,
  usersRegisteredTotal,
  ordersCompletedTotal,
  paymentsProcessedTotal,
  revenueTotal,
  cacheHitsTotal,
  cacheMissesTotal,
  redisConnectionsActive,
  applicationErrorsTotal,
  responseTimeByEndpoint,
  databaseConnectionPoolSize,
  databaseConnectionPoolUsed,
  rateLimitExceededTotal,
  authenticationAttemptsTotal,
  averageOrderValue,
  conversionRate,
  // Business metrics
  userRegistrationsBySource,
  productViewsTotal,
  cartAdditionsTotal,
  cartRemovalsTotal,
  wishlistAdditionsTotal,
  searchQueriesTotal,
  categoryViewsTotal,
  orderValueDistribution,
  userSessionDuration,
  productStockLevel,
  paymentMethodUsage,
  deliveryTime,
  customerRetentionRate,
  abandonedCartRate,
  productReturnRate,
};
