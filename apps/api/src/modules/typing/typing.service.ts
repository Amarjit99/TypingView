import { Injectable, Inject, BadRequestException, NotFoundException } from '@nestjs/common';
import { PRISMA_CLIENT } from '../../common/modules/prisma.module';
import { PrismaClient, Difficulty, LessonType } from '@typingmaster/database';
import { SubmitTypingResultInput } from '@typingmaster/validation';
import { PaginatedResult, TypingResult, TypingText, WeakKey, WeakFinger } from '@typingmaster/types';
import { getFinger, getHand, getDifficultyMultiplier, calculateLevel, xpProgress } from '@typingmaster/utils';
import { getSkipTake, paginate } from '@typingmaster/utils';

interface TypingHistoryFilter {
  page?: number;
  limit?: number;
  lessonType?: LessonType;
  difficulty?: Difficulty;
  startDate?: string;
  endDate?: string;
  sort?: string;
  order?: 'asc' | 'desc';
}

export interface TypingStats {
  totalTests: number;
  totalTimeTyped: number;
  totalCharsTyped: number;
  averageWpm: number;
  averageAccuracy: number;
  bestWpm: number;
  bestAccuracy: number;
  averageConsistency: number;
  wpmHistory: { date: string; wpm: number }[];
  accuracyHistory: { date: string; accuracy: number }[];
  typeDistribution: Record<string, number>;
  difficultyDistribution: Record<string, number>;
}

interface TypingTextQuery {
  type?: LessonType;
  difficulty?: Difficulty;
  language?: string;
  limit?: number;
}

@Injectable()
export class TypingService {
  constructor(@Inject(PRISMA_CLIENT) private prisma: PrismaClient) {}

  async submitResult(userId: string, input: SubmitTypingResultInput): Promise<TypingResult> {
    const result = await this.prisma.$transaction(async (tx) => {
      const xpEarned = this.calculateXp(input.wpm, input.accuracy, input.difficulty);
      const coinsEarned = this.calculateCoins(xpEarned);

      const typingResult = await tx.typingResult.create({
        data: {
          userId,
          lessonId: input.lessonId,
          wpm: input.wpm,
          rawWpm: input.rawWpm,
          accuracy: input.accuracy,
          correctChars: input.correctChars,
          incorrectChars: input.incorrectChars,
          missedChars: input.missedChars,
          totalChars: input.totalChars,
          timeSeconds: input.timeSeconds,
          wordsTyped: input.wordsTyped,
          difficulty: input.difficulty,
          lessonType: input.lessonType,
          keyboardLayout: (input as any).keyboardLayout || 'QWERTY',
          textLength: input.textLength,
          consistency: input.consistency,
          errors: input.errors,
          heatmapData: input.heatmapData,
          keyDurationData: input.keyDurationData,
          xpEarned,
          coinsEarned,
        },
      });

      const user = await tx.user.findUnique({
        where: { id: userId },
        select: { xp: true, coins: true, totalLessons: true, totalTimeTyped: true, bestWpm: true, bestAccuracy: true, averageWpm: true, averageAccuracy: true, streak: true, longestStreak: true },
      });

      if (!user) throw new NotFoundException('User not found');

      const newTotalTime = user.totalTimeTyped + input.timeSeconds;
      const newTotalLessons = user.totalLessons + 1;
      const newAverageWpm = Math.round(((user.averageWpm * user.totalLessons) + input.wpm) / newTotalLessons);
      const newAverageAccuracy = Math.round((((user.averageAccuracy * user.totalLessons) + input.accuracy) / newTotalLessons) * 100) / 100;
      const newBestWpm = Math.max(user.bestWpm, input.wpm);
      const newBestAccuracy = Math.max(user.bestAccuracy, input.accuracy);

      const lastActivity = await tx.dailyActivity.findFirst({
        where: { userId },
        orderBy: { date: 'desc' },
      });

      const today = new Date();
      today.setHours(0, 0, 0, 0);

      let newStreak = user.streak;
      if (!lastActivity) {
        newStreak = 1;
      } else {
        const lastDate = new Date(lastActivity.date);
        lastDate.setHours(0, 0, 0, 0);
        const diffDays = Math.floor((today.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24));
        if (diffDays === 1) {
          newStreak = user.streak + 1;
        } else if (diffDays > 1) {
          newStreak = 1;
        }
      }
      const newLongestStreak = Math.max(user.longestStreak, newStreak);

      await tx.user.update({
        where: { id: userId },
        data: {
          xp: { increment: xpEarned },
          coins: { increment: coinsEarned },
          totalLessons: { increment: 1 },
          totalTimeTyped: { increment: input.timeSeconds },
          averageWpm: newAverageWpm,
          averageAccuracy: newAverageAccuracy,
          bestWpm: newBestWpm,
          bestAccuracy: newBestAccuracy,
          streak: newStreak,
          longestStreak: newLongestStreak,
          level: calculateLevel(user.xp + xpEarned),
        },
      });

      await tx.xpTransaction.create({
        data: {
          userId,
          amount: xpEarned,
          source: 'typing_result',
          referenceId: typingResult.id,
          description: `Typing result - ${input.lessonType}`,
        },
      });

      await tx.coinTransaction.create({
        data: {
          userId,
          amount: coinsEarned,
          source: 'typing_result',
          referenceId: typingResult.id,
          description: `Typing result - ${input.lessonType}`,
        },
      });

      await tx.dailyActivity.upsert({
        where: { userId_date: { userId, date: today } },
        create: {
          userId,
          date: today,
          sessions: 1,
          timeTyped: input.timeSeconds,
          lessonsCompleted: 1,
          xpEarned,
          coinsEarned,
        },
        update: {
          sessions: { increment: 1 },
          timeTyped: { increment: input.timeSeconds },
          lessonsCompleted: { increment: 1 },
          xpEarned: { increment: xpEarned },
          coinsEarned: { increment: coinsEarned },
        },
      });

      const newAchievements = await this.checkAchievements(tx, userId, {
        wpm: input.wpm,
        accuracy: input.accuracy,
        totalLessons: newTotalLessons,
        bestWpm: newBestWpm,
        bestAccuracy: newBestAccuracy,
        consistency: input.consistency,
      });

      return { ...typingResult, newAchievements };
    });

    return result;
  }

  async getHistory(userId: string, filters: TypingHistoryFilter): Promise<PaginatedResult<TypingResult>> {
    const page = filters.page || 1;
    const limit = filters.limit || 20;
    const { skip, take } = getSkipTake(page, limit);

    const where: any = { userId };

    if (filters.lessonType) where.lessonType = filters.lessonType;
    if (filters.difficulty) where.difficulty = filters.difficulty;
    if (filters.startDate || filters.endDate) {
      where.completedAt = {};
      if (filters.startDate) where.completedAt.gte = new Date(filters.startDate);
      if (filters.endDate) where.completedAt.lte = new Date(filters.endDate);
    }

    const orderBy: any = {};
    const sortField = filters.sort || 'completedAt';
    const sortOrder = filters.order || 'desc';
    if (['wpm', 'accuracy', 'completedAt', 'timeSeconds', 'consistency'].includes(sortField)) {
      orderBy[sortField] = sortOrder;
    } else {
      orderBy.completedAt = 'desc';
    }

    const [data, total] = await Promise.all([
      this.prisma.typingResult.findMany({
        where,
        orderBy,
        skip,
        take,
      }),
      this.prisma.typingResult.count({ where }),
    ]);

    return paginate(data as unknown as TypingResult[], total, { page, limit });
  }

  async getStats(userId: string): Promise<TypingStats> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        totalLessons: true,
        totalTimeTyped: true,
        averageWpm: true,
        averageAccuracy: true,
        bestWpm: true,
        bestAccuracy: true,
      },
    });

    if (!user) throw new NotFoundException('User not found');

    const [aggregation, recentResults, typeDist, diffDist] = await Promise.all([
      this.prisma.typingResult.aggregate({
        where: { userId },
        _sum: { totalChars: true },
        _avg: { consistency: true },
      }),
      this.prisma.typingResult.findMany({
        where: { userId },
        orderBy: { completedAt: 'asc' },
        take: 50,
        select: { wpm: true, accuracy: true, completedAt: true },
      }),
      this.prisma.typingResult.groupBy({
        by: ['lessonType'],
        where: { userId },
        _count: true,
      }),
      this.prisma.typingResult.groupBy({
        by: ['difficulty'],
        where: { userId },
        _count: true,
      }),
    ]);

    const wpmHistory = recentResults.map((r) => ({
      date: r.completedAt.toISOString().split('T')[0],
      wpm: r.wpm,
    }));

    const accuracyHistory = recentResults.map((r) => ({
      date: r.completedAt.toISOString().split('T')[0],
      accuracy: r.accuracy,
    }));

    const typeDistribution: Record<string, number> = {};
    typeDist.forEach((t) => { typeDistribution[t.lessonType] = t._count; });

    const difficultyDistribution: Record<string, number> = {};
    diffDist.forEach((d) => { difficultyDistribution[d.difficulty] = d._count; });

    return {
      totalTests: user.totalLessons,
      totalTimeTyped: user.totalTimeTyped,
      totalCharsTyped: aggregation._sum.totalChars || 0,
      averageWpm: user.averageWpm,
      averageAccuracy: user.averageAccuracy,
      bestWpm: user.bestWpm,
      bestAccuracy: user.bestAccuracy,
      averageConsistency: Math.round((aggregation._avg.consistency || 0) * 100) / 100,
      wpmHistory,
      accuracyHistory,
      typeDistribution,
      difficultyDistribution,
    };
  }

  async getTypingText(query: TypingTextQuery): Promise<TypingText[]> {
    const where: any = { isPublished: true };

    if (query.type) where.type = query.type;
    if (query.difficulty) where.difficulty = query.difficulty;
    if (query.language) where.language = query.language;

    const lessons = await this.prisma.lesson.findMany({
      where,
      select: {
        id: true,
        content: true,
        type: true,
        difficulty: true,
        language: true,
        wordCount: true,
        charCount: true,
        source: true,
        tags: true,
      },
      take: query.limit || 10,
      orderBy: { createdAt: 'desc' },
    });

    return lessons.map((l) => ({
      id: l.id,
      content: l.content,
      type: l.type as LessonType,
      difficulty: l.difficulty as Difficulty,
      language: l.language,
      wordCount: l.wordCount,
      charCount: l.charCount,
      source: l.source,
      tags: l.tags as string[],
    })) as TypingText[];
  }

  async getWeakKeys(userId: string): Promise<WeakKey[]> {
    const results = await this.prisma.typingResult.findMany({
      where: { userId },
      orderBy: { completedAt: 'desc' },
      take: 50,
      select: { heatmapData: true },
    });

    const keyStats: Record<string, { count: number; errors: number; totalDuration: number; instances: number }> = {};

    for (const result of results) {
      const data = result.heatmapData as any;
      if (!data?.keys) continue;

      for (const [key, stats] of Object.entries<any>(data.keys)) {
        if (!keyStats[key]) {
          keyStats[key] = { count: 0, errors: 0, totalDuration: 0, instances: 0 };
        }
        keyStats[key].count += stats.count || 0;
        keyStats[key].errors += stats.errors || 0;
        keyStats[key].totalDuration += (stats.avgDuration || 0) * (stats.count || 0);
        keyStats[key].instances += 1;
      }
    }

    const weakKeys: WeakKey[] = Object.entries(keyStats)
      .filter(([_, stats]) => stats.count > 0)
      .map(([key, stats]) => {
        const accuracy = stats.count > 0 ? ((stats.count - stats.errors) / stats.count) * 100 : 100;
        const avgWpm = stats.instances > 0 ? Math.round(stats.count / stats.instances) : 0;
        const finger = getFinger(key);
        const hand = getHand(key);

        let trend: 'improving' | 'declining' | 'stable' = 'stable';

        return {
          key,
          accuracy: Math.round(accuracy * 100) / 100,
          avgWpm,
          frequency: stats.count,
          finger,
          hand,
          trend,
        } as WeakKey;
      })
      .sort((a, b) => a.accuracy - b.accuracy)
      .slice(0, 20);

    return weakKeys;
  }

  async getWeakFingers(userId: string): Promise<WeakFinger[]> {
    const results = await this.prisma.typingResult.findMany({
      where: { userId },
      orderBy: { completedAt: 'desc' },
      take: 50,
      select: { heatmapData: true },
    });

    const fingerStats: Record<string, { totalCount: number; totalErrors: number; instances: number }> = {};
    const fingerNames = ['pinky', 'ring', 'middle', 'index'];

    for (const result of results) {
      const data = result.heatmapData as any;
      if (!data?.keys) continue;

      for (const [key, stats] of Object.entries<any>(data.keys)) {
        const finger = getFinger(key);
        if (finger === 'unknown') continue;

        if (!fingerStats[finger]) {
          fingerStats[finger] = { totalCount: 0, totalErrors: 0, instances: 0 };
        }
        fingerStats[finger].totalCount += stats.count || 0;
        fingerStats[finger].totalErrors += stats.errors || 0;
        fingerStats[finger].instances += 1;
      }
    }

    const weakFingers: WeakFinger[] = Object.entries(fingerStats)
      .filter(([_, stats]) => stats.totalCount > 0)
      .map(([finger, stats]) => {
        const hand = ['q', 'w', 'e', 'r', 't', 'a', 's', 'd', 'f', 'g', 'z', 'x', 'c', 'v', 'b'].some(
          (k) => getFinger(k) === finger,
        )
          ? 'left'
          : 'right';
        const accuracy = stats.totalCount > 0 ? ((stats.totalCount - stats.totalErrors) / stats.totalCount) * 100 : 100;
        const weaknessScore = Math.round((100 - accuracy) * (stats.totalCount > 0 ? Math.min(stats.totalCount / 10, 10) : 1) * 100) / 100;

        return {
          finger,
          hand,
          accuracy: Math.round(accuracy * 100) / 100,
          avgWpm: stats.instances > 0 ? Math.round(stats.totalCount / stats.instances) : 0,
          weaknessScore,
        } as WeakFinger;
      })
      .sort((a, b) => b.weaknessScore - a.weaknessScore);

    return weakFingers;
  }

  private calculateXp(wpm: number, accuracy: number, difficulty: string): number {
    const baseXp = 10;
    const wpmBonus = Math.floor(wpm * 0.5);
    const accuracyBonus = Math.floor(Math.max(0, accuracy - 50) * 0.2);
    const difficultyMultiplier = getDifficultyMultiplier(difficulty);
    return Math.max(1, Math.floor((baseXp + wpmBonus + accuracyBonus) * difficultyMultiplier));
  }

  private calculateCoins(xpEarned: number): number {
    return Math.max(1, Math.floor(xpEarned * 0.4));
  }

  private async checkAchievements(
    tx: any,
    userId: string,
    context: { wpm: number; accuracy: number; totalLessons: number; bestWpm: number; bestAccuracy: number; consistency: number },
  ): Promise<string[]> {
    const unlocked: string[] = [];
    const achievements = await tx.achievement.findMany({ where: { hidden: false } });

    for (const achievement of achievements) {
      const criteria = achievement.criteria as any;
      const existing = await tx.userAchievement.findUnique({
        where: { userId_achievementId: { userId, achievementId: achievement.id } },
      });

      if (existing?.isCompleted) continue;

      let progress = 0;
      let isCompleted = false;

      switch (criteria.type) {
        case 'wpm':
          progress = Math.min(100, (context.bestWpm / criteria.value) * 100);
          isCompleted = context.bestWpm >= criteria.value;
          break;
        case 'accuracy':
          progress = Math.min(100, (context.bestAccuracy / criteria.value) * 100);
          isCompleted = context.bestAccuracy >= criteria.value;
          break;
        case 'lessons':
          progress = Math.min(100, (context.totalLessons / criteria.value) * 100);
          isCompleted = context.totalLessons >= criteria.value;
          break;
        case 'consistency':
          progress = Math.min(100, (context.consistency / criteria.value) * 100);
          isCompleted = context.consistency >= criteria.value;
          break;
      }

      if (progress > (existing?.progress || 0) || isCompleted) {
        await tx.userAchievement.upsert({
          where: { userId_achievementId: { userId, achievementId: achievement.id } },
          create: { userId, achievementId: achievement.id, progress, isCompleted, unlockedAt: isCompleted ? new Date() : undefined },
          update: { progress, isCompleted, ...(isCompleted ? { unlockedAt: new Date() } : {}) },
        });

        if (isCompleted) {
          unlocked.push(achievement.id);
          await tx.user.update({
            where: { id: userId },
            data: {
              xp: { increment: achievement.xpReward },
              coins: { increment: achievement.coinReward },
            },
          });
        }
      }
    }

    return unlocked;
  }
}
