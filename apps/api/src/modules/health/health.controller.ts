import { Controller, Get, Inject } from '@nestjs/common';
import { PRISMA_CLIENT } from '../../common/modules/prisma.module';
import { PrismaClient } from '@prisma/client';
import Redis from 'ioredis';
import { config } from '../../config/app.config';

@Controller('health')
export class HealthController {
  constructor(
    @Inject(PRISMA_CLIENT) private readonly prisma: PrismaClient,
  ) {}

  @Get()
  async check() {
    const uptime = Math.floor(process.uptime());

    let dbStatus = 'disconnected';
    let dbLatency = -1;
    try {
      const dbStart = Date.now();
      await this.prisma.$queryRawUnsafe('SELECT 1');
      dbLatency = Date.now() - dbStart;
      dbStatus = 'connected';
    } catch {
      dbStatus = 'disconnected';
    }

    let redisStatus = 'disconnected';
    let redisLatency = -1;
    let redis: Redis | null = null;
    try {
      redis = new Redis(config.redis.url, {
        password: config.redis.password,
        lazyConnect: true,
      });
      const redisStart = Date.now();
      await redis.ping();
      redisLatency = Date.now() - redisStart;
      redisStatus = 'connected';
    } catch {
      redisStatus = 'disconnected';
    } finally {
      if (redis) await redis.quit();
    }

    const allOk = dbStatus === 'connected' && redisStatus === 'connected';

    return {
      status: allOk ? 'ok' : 'degraded',
      timestamp: new Date().toISOString(),
      uptime,
      services: {
        database: { status: dbStatus, latency: dbLatency },
        redis: { status: redisStatus, latency: redisLatency },
      },
      version: '1.0.0',
    };
  }
}
