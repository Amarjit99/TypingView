import { Injectable, Inject } from '@nestjs/common';
import { PRISMA_CLIENT } from '../../../common/modules/prisma.module';

@Injectable()
export class AdminAnalyticsService {
  constructor(@Inject(PRISMA_CLIENT) private prisma: any) {}

  async getDashboardOverview() {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    const [totalUsers, activeToday, newToday, totalSessions, activeSubs, totalRevenue] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.user.count({ where: { lastActiveDate: { gte: todayStart } } }),
      this.prisma.user.count({ where: { createdAt: { gte: todayStart } } }),
      this.prisma.typingResult.count(),
      this.prisma.subscription.count({ where: { status: 'ACTIVE' } }),
      this.prisma.payment.aggregate({ _sum: { amount: true }, where: { status: 'COMPLETED' } }),
    ]);

    return { totalUsers, activeToday, newToday, totalSessions, activeSubs, totalRevenue: totalRevenue._sum.amount || 0 };
  }

  async getDailyStats(days: number = 30) {
    const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    const results = await this.prisma.$queryRawUnsafe(`
      SELECT 
        DATE(created_at) as date,
        COUNT(*) as sessions,
        AVG(wpm) as avg_wpm,
        AVG(accuracy) as avg_accuracy
      FROM typing_result
      WHERE created_at >= $1
      GROUP BY DATE(created_at)
      ORDER BY date ASC
    `, startDate);

    const dailyMap = new Map<string, any>();
    for (const r of results) dailyMap.set(r.date.toISOString().split('T')[0], r);

    const dailyStats = [];
    for (let i = 0; i < days; i++) {
      const d = new Date(startDate.getTime() + i * 24 * 60 * 60 * 1000);
      const key = d.toISOString().split('T')[0];
      const existing = dailyMap.get(key);
      dailyStats.push({
        date: key,
        sessions: existing?.sessions || 0,
        avgWpm: Math.round(existing?.avg_wpm || 0),
        avgAccuracy: Math.round((existing?.avg_accuracy || 0) * 100) / 100,
      });
    }
    return dailyStats;
  }

  async getUserGrowth(days: number = 30) {
    const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    const results = await this.prisma.$queryRawUnsafe(`
      SELECT DATE(created_at) as date, COUNT(*) as count
      FROM "User"
      WHERE created_at >= $1
      GROUP BY DATE(created_at)
      ORDER BY date ASC
    `, startDate);

    const dailyMap = new Map<string, number>();
    for (const r of results) dailyMap.set(r.date.toISOString().split('T')[0], r.count);

    const growth = [];
    let cumulative = 0;
    for (let i = 0; i < days; i++) {
      const d = new Date(startDate.getTime() + i * 24 * 60 * 60 * 1000);
      const key = d.toISOString().split('T')[0];
      cumulative += dailyMap.get(key) || 0;
      growth.push({ date: key, newUsers: dailyMap.get(key) || 0, totalUsers: cumulative });
    }
    return growth;
  }

  async getGameModeStats() {
    const results = await this.prisma.$queryRawUnsafe(`
      SELECT game_mode, COUNT(*) as count, AVG(wpm) as avg_wpm, AVG(accuracy) as avg_accuracy
      FROM typing_result
      GROUP BY game_mode
      ORDER BY count DESC
    `);
    return results;
  }

  async getTopUsers(limit: number = 10) {
    return this.prisma.user.findMany({
      orderBy: { totalXp: 'desc' },
      take: limit,
      select: { id: true, username: true, characterLevel: true, totalXp: true, gold: true },
    });
  }

  async getRevenueStats(months: number = 6) {
    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - months);

    const results = await this.prisma.$queryRawUnsafe(`
      SELECT 
        DATE_TRUNC('month', created_at) as month,
        COUNT(*) as transactions,
        SUM(amount) as revenue
      FROM payment
      WHERE status = 'COMPLETED' AND created_at >= $1
      GROUP BY DATE_TRUNC('month', created_at)
      ORDER BY month ASC
    `, startDate);
    return results;
  }

  async getSystemHealth() {
    const dbStart = Date.now();
    await this.prisma.$queryRawUnsafe('SELECT 1');
    const dbLatency = Date.now() - dbStart;

    return {
      database: { status: 'connected', latency: dbLatency },
      uptime: process.uptime(),
      memory: process.memoryUsage(),
      version: process.version,
    };
  }
}
