import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

@Injectable()
export class RedisHealthService {
  private readonly logger = new Logger(RedisHealthService.name);
  private redis: Redis | null = null;

  constructor(private configService: ConfigService) {
    const url = this.configService.get<string>('redis.url', 'redis://localhost:6379');
    const password = this.configService.get<string>('redis.password');
    try {
      this.redis = new Redis(url, {
        password,
        maxRetriesPerRequest: 1,
        retryStrategy: () => null,
        lazyConnect: true,
      });
    } catch {
      this.logger.warn('Failed to initialize Redis client for health check');
    }
  }

  async check(): Promise<{ status: string; latency?: number; error?: string }> {
    if (!this.redis) {
      return { status: 'disconnected', error: 'Redis client not initialized' };
    }

    try {
      const start = Date.now();
      await this.redis.ping();
      const latency = Date.now() - start;
      return { status: 'connected', latency };
    } catch (error: any) {
      this.logger.error(`Redis health check failed: ${error.message}`);
      return { status: 'disconnected', error: error.message };
    }
  }

  async isConnected(): Promise<boolean> {
    const result = await this.check();
    return result.status === 'connected';
  }

  async onModuleDestroy() {
    if (this.redis) {
      await this.redis.quit();
    }
  }
}
