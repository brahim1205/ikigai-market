import { createClient, RedisClientType } from 'redis';
import logger from '../utils/logger';

class RedisService {
  private client: RedisClientType | null = null;
  private isConnected: boolean = false;
  private redisEnabled: boolean = false;

  constructor() {
    // Vérifier si Redis est configuré
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const redisUrl = process.env.REDIS_URL;
    this.redisEnabled = !!redisUrl;

    logger.info(`Redis configuration check: REDIS_URL=${redisUrl ? 'configured' : 'missing'}`);
    if (!this.redisEnabled) {
      logger.warn('Redis not configured, running without cache. Performance may be impacted.');
      return;
    }

    this.client = createClient({
      url: redisUrl,
      socket: {
        connectTimeout: 60000,
      },
    });

    this.client.on('error', (err: Error) => {
      logger.warn('Redis Client Error (non-blocking):', err.message);
      this.isConnected = false;
    });

    this.client.on('connect', () => {
      logger.info('Redis Client Connected');
      this.isConnected = true;
    });

    this.client.on('ready', () => {
      logger.info('Redis Client Ready');
    });

    this.client.on('end', () => {
      logger.info('Redis Client Disconnected');
      this.isConnected = false;
    });
  }

  async connect(): Promise<boolean> {
    if (!this.redisEnabled || !this.client) {
      return false;
    }

    if (this.isConnected) {
      return true;
    }

    try {
      await this.client.connect();
      return true;
    } catch (error) {
      logger.warn('Redis connection failed, running without cache:', (error as Error).message);
      return false;
    }
  }

  async disconnect(): Promise<void> {
    if (this.isConnected && this.client) {
      await this.client.disconnect();
    }
  }

  // Generic cache methods
  async set(key: string, value: any, ttl?: number): Promise<void> {
    if (!this.isConnected || !this.client) {
      logger.debug('Redis not connected, skipping SET operation');
      return;
    }

    try {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const serializedValue = JSON.stringify(value);
      if (ttl) {
        await this.client.setEx(key, ttl, serializedValue);
      } else {
        await this.client.set(key, serializedValue);
      }
    } catch (error) {
      logger.warn('Redis SET error (non-blocking):', (error as Error).message);
    }
  }

  async get<T = any>(key: string): Promise<T | null> {
    if (!this.isConnected || !this.client) {
      logger.debug('Redis not connected, skipping GET operation');
      return null;
    }

    try {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const value = await this.client.get(key);
      return value ? JSON.parse(value) : null;
    } catch (error) {
      logger.warn('Redis GET error (non-blocking):', (error as Error).message);
      return null;
    }
  }

  async del(key: string): Promise<number> {
    if (!this.isConnected || !this.client) {
      logger.debug('Redis not connected, skipping DEL operation');
      return 0;
    }

    try {
      return await this.client.del(key);
    } catch (error) {
      logger.warn('Redis DEL error (non-blocking):', (error as Error).message);
      return 0;
    }
  }

  async exists(key: string): Promise<number> {
    if (!this.isConnected || !this.client) {
      logger.debug('Redis not connected, skipping EXISTS operation');
      return 0;
    }

    try {
      return await this.client.exists(key);
    } catch (error) {
      logger.warn('Redis EXISTS error (non-blocking):', (error as Error).message);
      return 0;
    }
  }

  async expire(key: string, ttl: number): Promise<number> {
    if (!this.isConnected || !this.client) {
      logger.debug('Redis not connected, skipping EXPIRE operation');
      return 0;
    }

    try {
      return await this.client.expire(key, ttl);
    } catch (error) {
      logger.warn('Redis EXPIRE error (non-blocking):', (error as Error).message);
      return 0;
    }
  }

  // Cache wrapper for functions
  async getOrSet<T>(key: string, fn: () => Promise<T>, ttl: number = 300): Promise<T> {
    if (!this.isConnected || !this.client) {
      logger.debug('Redis not connected, calling function directly');
      return await fn();
    }

    try {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const cached = await this.get<T>(key);
      if (cached !== null) {
        logger.debug(`Cache hit for key: ${key}`);
        return cached;
      }

      logger.debug(`Cache miss for key: ${key}`);
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const result = await fn();
      await this.set(key, result, ttl);
      return result;
    } catch (error) {
      logger.warn('Redis getOrSet error (non-blocking):', (error as Error).message);
      // Fallback to function call if cache fails
      return await fn();
    }
  }

  // Session management
  async setSession(sessionId: string, data: any, ttl: number = 3600): Promise<void> {
    if (!this.isConnected || !this.client) {
      logger.debug('Redis not connected, skipping session storage');
      return;
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const key = `session:${sessionId}`;
    await this.set(key, data, ttl);
  }

  async getSession(sessionId: string): Promise<any> {
    if (!this.isConnected || !this.client) {
      logger.debug('Redis not connected, skipping session retrieval');
      return null;
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const key = `session:${sessionId}`;
    return await this.get(key);
  }

  async deleteSession(sessionId: string): Promise<number> {
    if (!this.isConnected || !this.client) {
      logger.debug('Redis not connected, skipping session deletion');
      return 0;
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const key = `session:${sessionId}`;
    return await this.del(key);
  }

  // Rate limiting
  async incrementRateLimit(identifier: string, window: number = 60): Promise<number> {
    if (!this.isConnected || !this.client) {
      logger.debug('Redis not connected, skipping rate limiting');
      return 1; // Allow request
    }

    try {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const key = `ratelimit:${identifier}`;
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const count = await this.client.incr(key);

      if (count === 1) {
        await this.client.expire(key, window);
      }

      return count;
    } catch (error) {
      logger.warn('Redis rate limiting error (non-blocking):', (error as Error).message);
      return 1; // Allow request on error
    }
  }

  async getRateLimit(identifier: string): Promise<number> {
    if (!this.isConnected || !this.client) {
      logger.debug('Redis not connected, skipping rate limit check');
      return 0;
    }

    try {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const key = `ratelimit:${identifier}`;
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const count = await this.client.get(key);
      return count ? parseInt(count) : 0;
    } catch (error) {
      logger.warn('Redis rate limit check error (non-blocking):', (error as Error).message);
      return 0;
    }
  }

  // Health check
  async ping(): Promise<boolean> {
    if (!this.client) {
      return false;
    }

    try {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const result = await this.client.ping();
      return result === 'PONG';
    } catch (error) {
      logger.error('Redis PING error:', (error as Error).message);
      return false;
    }
  }

  // Get client for advanced operations
  getClient(): RedisClientType | null {
    return this.client;
  }
}

// Export singleton instance
export const redisService = new RedisService();
export default redisService;
