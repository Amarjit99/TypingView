import { Injectable, NotFoundException, Inject } from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import { PRISMA_CLIENT } from '../../common/modules/prisma.module';
import { PrismaClient } from '@typingmaster/database';
import { computeKeystrokeAnalytics } from './utils/keystroke-analytics';

@Injectable()
export class AnalyticsService {
  constructor(
    @Inject(PRISMA_CLIENT) private prisma: PrismaClient,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
  ) {}

  async getUserAnalytics(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    const [results, dailyActivity, weeklyActivity, monthlyActivity, keystroke] = await Promise.all([
      this.prisma.typingResult.findMany({
        where: { userId },
        orderBy: { completedAt: 'asc' },
        select: { wpm: true, accuracy: true, completedAt: true },
      }),
      this.getDailyActivity(userId),
      this.getWeeklyActivity(userId),
      this.getMonthlyActivity(userId),
      this.getKeystrokeAnalytics(userId),
    ]);

    const wpmHistory = results.map((r) => ({ date: r.completedAt.toISOString(), value: r.wpm }));
    const accuracyHistory = results.map((r) => ({ date: r.completedAt.toISOString(), value: r.accuracy }));

    return {
      userId,
      totalSessions: results.length,
      totalTimeTyped: user.totalTimeTyped,
      totalCharsTyped: 0,
      averageWpm: user.averageWpm,
      averageAccuracy: user.averageAccuracy,
      bestWpm: user.bestWpm,
      bestAccuracy: user.bestAccuracy,
      wpmHistory,
      accuracyHistory,
      dailyActivity,
      weeklyActivity,
      monthlyActivity,
      weakKeys: keystroke.weakKeys,
      strongKeys: keystroke.strongKeys,
      fingerUsage: keystroke.fingerUsage,
      improvementRate: this.calculateImprovementRate(results),
      consistencyScore: this.calculateConsistency(results),
    };
  }

  async getPerformanceReport(userId: string, period: string, startDate?: string, endDate?: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    const end = endDate ? new Date(endDate) : new Date();
    const start = startDate ? new Date(startDate) : new Date(end.getTime() - 30 * 24 * 60 * 60 * 1000);

    const sessions = await this.prisma.typingResult.findMany({
      where: { userId, completedAt: { gte: start, lte: end } },
      orderBy: { completedAt: 'asc' },
    });

    if (sessions.length === 0) {
      return {
        period,
        startDate: start,
        endDate: end,
        summary: {
          totalSessions: 0, totalTime: 0, averageWpm: 0, averageAccuracy: 0,
          improvement: 0, consistencyScore: 0,
          bestSession: null,
        },
        trends: [],
        recommendations: ['Complete more typing sessions to generate a performance report.'],
      };
    }

    const avgWpm = sessions.reduce((s, r) => s + r.wpm, 0) / sessions.length;
    const avgAccuracy = sessions.reduce((s, r) => s + r.accuracy, 0) / sessions.length;
    const totalTime = sessions.reduce((s, r) => s + r.timeSeconds, 0);

    const firstHalf = sessions.slice(0, Math.floor(sessions.length / 2));
    const secondHalf = sessions.slice(Math.floor(sessions.length / 2));
    const firstAvg = firstHalf.length ? firstHalf.reduce((s, r) => s + r.wpm, 0) / firstHalf.length : 0;
    const secondAvg = secondHalf.length ? secondHalf.reduce((s, r) => s + r.wpm, 0) / secondHalf.length : 0;
    const improvement = firstAvg > 0 ? ((secondAvg - firstAvg) / firstAvg) * 100 : 0;

    const bestSession = sessions.reduce((best, r) => (r.wpm > (best?.wpm ?? 0) ? r : best), sessions[0]);

    const keystroke = await this.getKeystrokeAnalytics(userId);

    return {
      period,
      startDate: start,
      endDate: end,
      summary: {
        totalSessions: sessions.length,
        totalTime,
        averageWpm: Math.round(avgWpm),
        averageAccuracy: Math.round(avgAccuracy * 100) / 100,
        improvement: Math.round(improvement * 100) / 100,
        consistencyScore: this.calculateConsistency(sessions),
        bestSession: { date: bestSession.completedAt, wpm: bestSession.wpm, accuracy: bestSession.accuracy },
      },
      trends: this.calculateTrends(sessions),
      recommendations: this.generateRecommendations(avgWpm, avgAccuracy, sessions.length),
      weakKeys: keystroke.weakKeys,
      strongKeys: keystroke.strongKeys,
      fingerUsage: keystroke.fingerUsage,
    };
  }

  private async getKeystrokeAnalytics(userId: string) {
    const cacheKey = `keystroke:${userId}`;
    const cached = await this.cacheManager.get<any>(cacheKey);
    if (cached) return cached;

    const result = await computeKeystrokeAnalytics(userId, this.prisma);

    await this.cacheManager.set(cacheKey, result, 300_000);
    return result;
  }

  async getUserTrends(userId: string, days = 30) {
    const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    const sessions = await this.prisma.typingResult.findMany({
      where: { userId, completedAt: { gte: startDate } },
      orderBy: { completedAt: 'asc' },
    });

    const dailyMap = new Map<string, { wpm: number[]; accuracy: number[]; count: number; time: number }>();
    for (const session of sessions) {
      const day = session.completedAt.toISOString().split('T')[0];
      const entry = dailyMap.get(day) ?? { wpm: [], accuracy: [], count: 0, time: 0 };
      entry.wpm.push(session.wpm);
      entry.accuracy.push(session.accuracy);
      entry.count++;
      entry.time += session.timeSeconds;
      dailyMap.set(day, entry);
    }

    const daily = Array.from(dailyMap.entries()).map(([date, data]) => ({
      date,
      sessions: data.count,
      averageWpm: Math.round(data.wpm.reduce((a, b) => a + b, 0) / data.wpm.length),
      averageAccuracy: Math.round((data.accuracy.reduce((a, b) => a + b, 0) / data.accuracy.length) * 100) / 100,
      totalTime: data.time,
    }));

    return { userId, days, daily };
  }

  async getAdminAnalytics() {
    const totalUsers = await this.prisma.user.count({ where: { deletedAt: null } });
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const activeUsers = await this.prisma.user.count({ where: { deletedAt: null, lastLoginAt: { gte: thirtyDaysAgo } } });
    const totalSessions = await this.prisma.typingResult.count();
    const newUsersToday = await this.prisma.user.count({
      where: { deletedAt: null, createdAt: { gte: new Date(new Date().toISOString().split('T')[0]) } },
    });
    const revenue = await this.prisma.payment.aggregate({ _sum: { amount: true }, where: { status: 'COMPLETED' } });
    const activeSubscriptions = await this.prisma.subscription.count({ where: { status: 'ACTIVE' } });
    const avgStats = await this.prisma.typingResult.aggregate({ _avg: { wpm: true, accuracy: true } });

    const thirtyDaysResults = await this.prisma.typingResult.findMany({
      where: { completedAt: { gte: thirtyDaysAgo } },
      select: { completedAt: true },
    });
    const dailyCounts = new Map<string, number>();
    for (const r of thirtyDaysResults) {
      const day = r.completedAt.toISOString().split('T')[0];
      dailyCounts.set(day, (dailyCounts.get(day) ?? 0) + 1);
    }
    const userGrowth = Array.from(dailyCounts.entries()).map(([date, count]) => ({ date, value: count }));

    return {
      totalUsers,
      activeUsers,
      newUsersToday,
      totalSessions,
      averageWpm: Math.round(avgStats._avg.wpm ?? 0),
      averageAccuracy: Math.round((avgStats._avg.accuracy ?? 0) * 100) / 100,
      totalRevenue: revenue._sum.amount ?? 0,
      activeSubscriptions,
      userGrowth,
      revenueGrowth: [],
      popularLessons: [],
      peakUsageHours: [],
    };
  }

  private async getDailyActivity(userId: string) {
    return this.prisma.dailyActivity.findMany({
      where: { userId },
      orderBy: { date: 'desc' },
      take: 30,
    });
  }

  private async getWeeklyActivity(userId: string) {
    const data = await this.prisma.typingResult.findMany({
      where: { userId },
      select: { wpm: true, accuracy: true, timeSeconds: true, xpEarned: true, completedAt: true },
    });

    const weeklyMap = new Map<string, { sessions: number; wpm: number[]; accuracy: number[]; time: number; xp: number }>();
    for (const r of data) {
      const d = new Date(r.completedAt);
      const weekStart = new Date(d);
      weekStart.setDate(d.getDate() - d.getDay());
      const weekKey = weekStart.toISOString().split('T')[0];
      const entry = weeklyMap.get(weekKey) ?? { sessions: 0, wpm: [], accuracy: [], time: 0, xp: 0 };
      entry.sessions++;
      entry.wpm.push(r.wpm);
      entry.accuracy.push(r.accuracy);
      entry.time += r.timeSeconds;
      entry.xp += r.xpEarned;
      weeklyMap.set(weekKey, entry);
    }

    return Array.from(weeklyMap.entries()).map(([week, e]) => ({
      week,
      year: new Date(week).getFullYear(),
      sessions: e.sessions,
      averageWpm: Math.round(e.wpm.reduce((a, b) => a + b, 0) / e.wpm.length),
      averageAccuracy: Math.round((e.accuracy.reduce((a, b) => a + b, 0) / e.accuracy.length) * 100) / 100,
      totalTime: e.time,
      xpEarned: e.xp,
    }));
  }

  private async getMonthlyActivity(userId: string) {
    const data = await this.prisma.typingResult.findMany({
      where: { userId },
      select: { wpm: true, accuracy: true, timeSeconds: true, xpEarned: true, completedAt: true },
    });

    const monthlyMap = new Map<string, { sessions: number; wpm: number[]; accuracy: number[]; time: number; xp: number; lessons: number }>();
    for (const r of data) {
      const monthKey = r.completedAt.toISOString().slice(0, 7);
      const entry = monthlyMap.get(monthKey) ?? { sessions: 0, wpm: [], accuracy: [], time: 0, xp: 0, lessons: 1 };
      entry.sessions++;
      entry.wpm.push(r.wpm);
      entry.accuracy.push(r.accuracy);
      entry.time += r.timeSeconds;
      entry.xp += r.xpEarned;
      entry.lessons++;
      monthlyMap.set(monthKey, entry);
    }

    return Array.from(monthlyMap.entries()).map(([month, e]) => ({
      month,
      year: new Date(month).getFullYear(),
      sessions: e.sessions,
      averageWpm: Math.round(e.wpm.reduce((a, b) => a + b, 0) / e.wpm.length),
      averageAccuracy: Math.round((e.accuracy.reduce((a, b) => a + b, 0) / e.accuracy.length) * 100) / 100,
      totalTime: e.time,
      xpEarned: e.xp,
      lessonsCompleted: e.lessons,
    }));
  }

  private calculateImprovementRate(results: { wpm: number; completedAt: Date }[]) {
    if (results.length < 2) return 0;
    const first = results[0].wpm;
    const last = results[results.length - 1].wpm;
    return first > 0 ? Math.round(((last - first) / first) * 10000) / 100 : 0;
  }

  private calculateConsistency(results: { wpm: number }[]) {
    if (results.length < 2) return 100;
    const avg = results.reduce((s, r) => s + r.wpm, 0) / results.length;
    const variance = results.reduce((s, r) => s + Math.pow(r.wpm - avg, 2), 0) / results.length;
    const stdDev = Math.sqrt(variance);
    const cv = avg > 0 ? stdDev / avg : 0;
    return Math.round(Math.max(0, Math.min(100, (1 - cv) * 100)) * 100) / 100;
  }

  private calculateTrends(sessions: { wpm: number; accuracy: number; completedAt: Date }[]) {
    if (sessions.length < 2) return [];
    const firstHalf = sessions.slice(0, Math.floor(sessions.length / 2));
    const secondHalf = sessions.slice(Math.floor(sessions.length / 2));

    const firstWpm = firstHalf.reduce((s, r) => s + r.wpm, 0) / firstHalf.length;
    const secondWpm = secondHalf.reduce((s, r) => s + r.wpm, 0) / secondHalf.length;
    const firstAcc = firstHalf.reduce((s, r) => s + r.accuracy, 0) / firstHalf.length;
    const secondAcc = secondHalf.reduce((s, r) => s + r.accuracy, 0) / secondHalf.length;

    const wpmChange = firstWpm > 0 ? ((secondWpm - firstWpm) / firstWpm) * 100 : 0;
    const accChange = firstAcc > 0 ? ((secondAcc - firstAcc) / firstAcc) * 100 : 0;

    return [
      {
        metric: 'wpm',
        direction: wpmChange > 1 ? 'up' : wpmChange < -1 ? 'down' : 'stable',
        percentage: Math.round(wpmChange * 100) / 100,
        period: 'overall',
      },
      {
        metric: 'accuracy',
        direction: accChange > 0.5 ? 'up' : accChange < -0.5 ? 'down' : 'stable',
        percentage: Math.round(accChange * 100) / 100,
        period: 'overall',
      },
    ];
  }

  private generateRecommendations(avgWpm: number, avgAccuracy: number, sessionCount: number) {
    const recommendations: string[] = [];
    if (sessionCount < 10) recommendations.push('Complete more typing sessions for better analysis.');
    if (avgWpm < 40) recommendations.push('Practice daily to improve your typing speed.');
    if (avgAccuracy < 90) recommendations.push('Focus on accuracy by slowing down and using proper finger placement.');
    if (avgWpm >= 60 && avgAccuracy >= 95) recommendations.push('Great form! Try challenging yourself with harder content.');
    if (recommendations.length === 0) recommendations.push('Keep up the consistent practice!');
    return recommendations;
  }
}
