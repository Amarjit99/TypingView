import { Injectable, Inject } from '@nestjs/common';
import { PRISMA_CLIENT } from '../../common/modules/prisma.module';
import { PrismaClient } from '@typingmaster/database';

@Injectable()
export class LeaderboardService {
  constructor(@Inject(PRISMA_CLIENT) private prisma: PrismaClient) {}

  async getGlobal(page = 1, limit = 50, period?: string, classFilter?: string, gameType?: string) {
    const skip = (page - 1) * limit;

    if (period === 'weekly') return this.getWeekly(page, limit, classFilter, gameType);
    if (period === 'monthly') return this.getMonthly(page, limit, classFilter, gameType);

    const where: any = { deletedAt: null };
    if (classFilter && classFilter !== 'all') where.characterClass = classFilter;

    const orderMap: Record<string, any> = {
      wpm: { averageWpm: 'desc' },
      accuracy: { averageAccuracy: 'desc' },
      xp: { xp: 'desc' },
      gold: { gold: 'desc' },
      streak: { streak: 'desc' },
      wins: { totalWins: 'desc' },
    };

    const orderBy = gameType && orderMap[gameType] ? orderMap[gameType] : { xp: 'desc' };

    const selectFields = {
      id: true,
      username: true,
      displayName: true,
      avatarUrl: true,
      level: true,
      xp: true,
      gold: true,
      averageWpm: true,
      averageAccuracy: true,
      totalLessons: true,
      streak: true,
      totalWins: true,
      characterClass: true,
    };

    const [items, total] = await Promise.all([
      this.prisma.user.findMany({ where, orderBy, skip, take: limit, select: selectFields }),
      this.prisma.user.count({ where }),
    ]);

    const ranked = items.map((u, i) => ({ rank: skip + i + 1, ...u }));
    return { items: ranked, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async getByType(type: string, page = 1, limit = 50, period?: string) {
    const skip = (page - 1) * limit;
    const now = new Date();
    let dateFilter: any = {};

    if (period === 'weekly') {
      const startOfWeek = new Date(now);
      startOfWeek.setUTCHours(0, 0, 0, 0);
      startOfWeek.setUTCDate(startOfWeek.getUTCDate() - startOfWeek.getUTCDay());
      dateFilter = { completedAt: { gte: startOfWeek } };
    } else if (period === 'monthly') {
      const startOfMonth = new Date(now);
      startOfMonth.setUTCDate(1);
      startOfMonth.setUTCHours(0, 0, 0, 0);
      dateFilter = { completedAt: { gte: startOfMonth } };
    }

    if (type === 'wpm') {
      const aggregation = await this.prisma.typingResult.groupBy({
        by: ['userId'],
        where: dateFilter,
        _avg: { wpm: true },
        _count: true,
        orderBy: { _avg: { wpm: 'desc' } },
        skip,
        take: limit,
      });
      const userIds = aggregation.map(a => a.userId);
      const users = userIds.length > 0 ? await this.prisma.user.findMany({
        where: { id: { in: userIds }, deletedAt: null },
        select: { id: true, username: true, displayName: true, avatarUrl: true, level: true, characterClass: true },
      }) : [];
      const userMap = new Map(users.map(u => [u.id, u]));
      const items = aggregation.map((a, i) => ({ rank: skip + i + 1, userId: a.userId, ...(userMap.get(a.userId) ?? {}), value: Math.round(a._avg?.wpm ?? 0), gamesPlayed: a._count }));
      const total = await this.prisma.typingResult.groupBy({ by: ['userId'], where: dateFilter, _count: true });
      return { items, total: total.length, page, limit, totalPages: Math.ceil(total.length / limit) };
    }

    if (type === 'accuracy') {
      const aggregation = await this.prisma.typingResult.groupBy({
        by: ['userId'],
        where: dateFilter,
        _avg: { accuracy: true },
        _count: true,
        orderBy: { _avg: { accuracy: 'desc' } },
        skip,
        take: limit,
      });
      const userIds = aggregation.map(a => a.userId);
      const users = userIds.length > 0 ? await this.prisma.user.findMany({
        where: { id: { in: userIds }, deletedAt: null },
        select: { id: true, username: true, displayName: true, avatarUrl: true, level: true, characterClass: true },
      }) : [];
      const userMap = new Map(users.map(u => [u.id, u]));
      const items = aggregation.map((a, i) => ({ rank: skip + i + 1, userId: a.userId, ...(userMap.get(a.userId) ?? {}), value: Math.round((a._avg?.accuracy ?? 0) * 100) / 100, gamesPlayed: a._count }));
      const total = await this.prisma.typingResult.groupBy({ by: ['userId'], where: dateFilter, _count: true });
      return { items, total: total.length, page, limit, totalPages: Math.ceil(total.length / limit) };
    }

    const userOrderMap: Record<string, any> = {
      xp: { xp: 'desc' },
      gold: { gold: 'desc' },
      streak: { streak: 'desc' },
      wins: { totalWins: 'desc' },
    };
    const orderBy = userOrderMap[type] || { xp: 'desc' };

    const [items, total] = await Promise.all([
      this.prisma.user.findMany({
        where: { deletedAt: null },
        orderBy,
        skip,
        take: limit,
        select: { id: true, username: true, displayName: true, avatarUrl: true, level: true, xp: true, gold: true, streak: true, totalWins: true, characterClass: true, averageWpm: true, averageAccuracy: true },
      }),
      this.prisma.user.count({ where: { deletedAt: null } }),
    ]);

    const valueKeyMap: Record<string, string> = { xp: 'xp', gold: 'gold', streak: 'streak', wins: 'totalWins' };
    return { items: items.map((u, i) => ({ rank: skip + i + 1, ...u, value: u[valueKeyMap[type] || 'xp'] })), total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async getWeekly(page = 1, limit = 50, classFilter?: string, gameType?: string) {
    const startOfWeek = new Date();
    startOfWeek.setUTCHours(0, 0, 0, 0);
    startOfWeek.setUTCDate(startOfWeek.getUTCDate() - startOfWeek.getUTCDay());
    return this.getLeaderboardByDateRange(startOfWeek, page, limit, classFilter, gameType);
  }

  async getMonthly(page = 1, limit = 50, classFilter?: string, gameType?: string) {
    const startOfMonth = new Date();
    startOfMonth.setUTCDate(1);
    startOfMonth.setUTCHours(0, 0, 0, 0);
    return this.getLeaderboardByDateRange(startOfMonth, page, limit, classFilter, gameType);
  }

  async getFriends(userId: string, page = 1, limit = 50, sortBy = 'xp') {
    const friendIds = await this.prisma.friend.findMany({
      where: {
        OR: [
          { userId, status: 'ACCEPTED' },
          { friendId: userId, status: 'ACCEPTED' },
        ],
      },
      select: { userId: true, friendId: true },
    });

    const ids = new Set<string>();
    ids.add(userId);
    for (const f of friendIds) {
      ids.add(f.userId === userId ? f.friendId : f.userId);
    }

    const orderMap: Record<string, any> = { xp: { xp: 'desc' }, wpm: { averageWpm: 'desc' }, accuracy: { averageAccuracy: 'desc' }, gold: { gold: 'desc' }, streak: { streak: 'desc' } };
    const orderBy = orderMap[sortBy] || { xp: 'desc' };

    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      this.prisma.user.findMany({
        where: { id: { in: [...ids] }, deletedAt: null },
        orderBy,
        skip,
        take: limit,
        select: {
          id: true, username: true, displayName: true, avatarUrl: true,
          level: true, xp: true, gold: true, averageWpm: true, averageAccuracy: true,
          totalLessons: true, streak: true, totalWins: true, characterClass: true,
        },
      }),
      this.prisma.user.count({ where: { id: { in: [...ids] }, deletedAt: null } }),
    ]);

    const ranked = items.map((u, i) => ({ rank: skip + i + 1, ...u }));
    return { items: ranked, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async getUserRank(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { xp: true, averageWpm: true, averageAccuracy: true, gold: true, streak: true, totalWins: true, level: true, username: true, displayName: true, avatarUrl: true },
    });
    if (!user) return null;

    const [xpRank, wpmRank, accuracyRank, goldRank, streakRank, winsRank] = await Promise.all([
      this.prisma.user.count({ where: { deletedAt: null, xp: { gt: user.xp } } }),
      this.prisma.user.count({ where: { deletedAt: null, averageWpm: { gt: user.averageWpm } } }),
      this.prisma.user.count({ where: { deletedAt: null, averageAccuracy: { gt: user.averageAccuracy } } }),
      this.prisma.user.count({ where: { deletedAt: null, gold: { gt: user.gold } } }),
      this.prisma.user.count({ where: { deletedAt: null, streak: { gt: user.streak } } }),
      this.prisma.user.count({ where: { deletedAt: null, totalWins: { gt: user.totalWins } } }),
    ]);

    return {
      userId,
      username: user.username,
      displayName: user.displayName,
      avatarUrl: user.avatarUrl,
      level: user.level,
      ranks: {
        xp: xpRank + 1,
        wpm: wpmRank + 1,
        accuracy: accuracyRank + 1,
        gold: goldRank + 1,
        streak: streakRank + 1,
        wins: winsRank + 1,
      },
      values: {
        xp: user.xp,
        wpm: user.averageWpm,
        accuracy: user.averageAccuracy,
        gold: user.gold,
        streak: user.streak,
        wins: user.totalWins,
      },
    };
  }

  async getByClass(characterClass: string, page = 1, limit = 50, sortBy = 'xp') {
    const skip = (page - 1) * limit;
    const orderMap: Record<string, any> = { xp: { xp: 'desc' }, wpm: { averageWpm: 'desc' }, accuracy: { averageAccuracy: 'desc' }, gold: { gold: 'desc' }, streak: { streak: 'desc' }, wins: { totalWins: 'desc' } };
    const orderBy = orderMap[sortBy] || { xp: 'desc' };

    const [items, total] = await Promise.all([
      this.prisma.user.findMany({
        where: { deletedAt: null, characterClass },
        orderBy,
        skip,
        take: limit,
        select: { id: true, username: true, displayName: true, avatarUrl: true, level: true, xp: true, gold: true, averageWpm: true, averageAccuracy: true, totalLessons: true, streak: true, totalWins: true, characterClass: true },
      }),
      this.prisma.user.count({ where: { deletedAt: null, characterClass } }),
    ]);

    return { items: items.map((u, i) => ({ rank: skip + i + 1, ...u })), total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async getHistory(userId: string) {
    const results = await this.prisma.typingResult.findMany({
      where: { userId, completedAt: { not: null } },
      orderBy: { completedAt: 'desc' },
      take: 100,
      select: { completedAt: true, wpm: true, accuracy: true },
    });
    return results.map((r, i) => ({
      date: r.completedAt,
      rank: i + 1,
      wpm: Math.round(r.wpm),
      accuracy: Math.round(r.accuracy * 100) / 100,
    }));
  }

  private async getLeaderboardByDateRange(since: Date, page: number, limit: number, classFilter?: string, gameType?: string) {
    const skip = (page - 1) * limit;

    const where: any = { completedAt: { gte: since } };
    if (classFilter && classFilter !== 'all') {
      const classUserIds = await this.prisma.user.findMany({
        where: { characterClass: classFilter },
        select: { id: true },
      });
      where.userId = { in: classUserIds.map(u => u.id) };
    }

    const aggregation = await this.prisma.typingResult.groupBy({
      by: ['userId'],
      where,
      _sum: { xpEarned: true, timeSeconds: true },
      _avg: { wpm: true, accuracy: true },
      _count: true,
      orderBy: { _sum: { xpEarned: 'desc' } },
      skip,
      take: limit,
    });

    const userIds = aggregation.map((a) => a.userId);
    const users = userIds.length > 0
      ? await this.prisma.user.findMany({
          where: { id: { in: userIds }, deletedAt: null },
          select: { id: true, username: true, displayName: true, avatarUrl: true, level: true, xp: true, gold: true, streak: true, totalWins: true, characterClass: true },
        })
      : [];
    const userMap = new Map(users.map((u) => [u.id, u]));

    const items = aggregation.map((a, i) => ({
      rank: skip + i + 1,
      userId: a.userId,
      ...(userMap.get(a.userId) ?? {}),
      totalXpEarned: a._sum?.xpEarned ?? 0,
      averageWpm: Math.round(a._avg?.wpm ?? 0),
      averageAccuracy: Math.round((a._avg?.accuracy ?? 0) * 100) / 100,
      lessonsCompleted: a._count?._all ?? 0,
      totalTimeSeconds: a._sum?.timeSeconds ?? 0,
    }));

    const total = await this.prisma.typingResult.groupBy({
      by: ['userId'],
      where,
      _count: true,
    });

    return { items, total: total.length, page, limit, totalPages: Math.ceil(total.length / limit) };
  }
}
