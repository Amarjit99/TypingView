import { Injectable, NotFoundException, BadRequestException, Inject, Logger } from '@nestjs/common';
import { PRISMA_CLIENT } from '../../common/modules/prisma.module';
import { PrismaClient } from '@typingmaster/database';

const LEVEL_TITLES: Record<number, string> = {
  1: 'Novice Typist',
  10: 'Keyboard Warrior',
  20: 'Typing Pro',
  30: 'Speed Demon',
  50: 'Keyboard Legend',
  75: 'Typing Master',
  100: 'Typing Grandmaster',
};

@Injectable()
export class AchievementsService {
  private readonly logger = new Logger(AchievementsService.name);

  constructor(@Inject(PRISMA_CLIENT) private prisma: PrismaClient) {}

  async findAll() {
    return this.prisma.achievement.findMany({ orderBy: { order: 'asc' } });
  }

  async getUserAchievements(userId: string) {
    const achievements = await this.prisma.achievement.findMany({
      orderBy: { order: 'asc' },
    });
    const userAchievements = await this.prisma.userAchievement.findMany({
      where: { userId },
    });
    const uaMap = new Map(userAchievements.map((ua) => [ua.achievementId, ua]));

    return achievements.map((a) => ({
      ...a,
      progress: uaMap.get(a.id)?.progress ?? 0,
      isCompleted: uaMap.get(a.id)?.isCompleted ?? false,
      unlockedAt: uaMap.get(a.id)?.unlockedAt ?? null,
    }));
  }

  async getUserBadges(userId: string) {
    return this.prisma.userBadge.findMany({
      where: { userId },
      include: { badge: true },
      orderBy: { unlockedAt: 'desc' },
    });
  }

  async getXpHistory(userId: string, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      this.prisma.xpTransaction.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.xpTransaction.count({ where: { userId } }),
    ]);
    return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async getCoinHistory(userId: string, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      this.prisma.coinTransaction.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.coinTransaction.count({ where: { userId } }),
    ]);
    return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async getLevelProgress(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { xp: true, level: true },
    });
    if (!user) throw new NotFoundException('User not found');

    const levelInfo = this.getLevelInfo(user.level);
    const currentXp = user.xp;
    const xpIntoLevel = currentXp - levelInfo.xpRequired;
    const progressMax = levelInfo.xpToNext;

    return {
      ...levelInfo,
      currentXp,
      xpIntoLevel: Math.max(0, xpIntoLevel),
      progressMax,
      percentage: progressMax > 0 ? Math.min(100, Math.round((xpIntoLevel / progressMax) * 100)) : 100,
    };
  }

  getLevelInfo(level: number) {
    const xpRequired = this.xpForLevel(level);
    const xpToNext = this.xpForLevel(level + 1) - xpRequired;
    const title = this.getLevelTitle(level);
    return { level, xpRequired, xpToNext, title };
  }

  async getUserAchievementDetail(userId: string, achievementId: string) {
    const achievement = await this.prisma.achievement.findUnique({
      where: { id: achievementId },
    });
    if (!achievement) throw new NotFoundException('Achievement not found');

    const ua = await this.prisma.userAchievement.findUnique({
      where: { userId_achievementId: { userId, achievementId } },
    });

    return {
      ...achievement,
      progress: ua?.progress ?? 0,
      isCompleted: ua?.isCompleted ?? false,
      unlockedAt: ua?.unlockedAt ?? null,
      claimedAt: ua?.claimedAt ?? null,
    };
  }

  async getProgress(userId: string) {
    const [achievements, userAchievements] = await Promise.all([
      this.prisma.achievement.findMany({ orderBy: { order: 'asc' } }),
      this.prisma.userAchievement.findMany({ where: { userId } }),
    ]);

    const uaMap = new Map(userAchievements.map((ua) => [ua.achievementId, ua]));

    return achievements.map((a) => {
      const ua = uaMap.get(a.id);
      return {
        id: a.id,
        name: a.name,
        description: a.description,
        icon: a.icon,
        category: a.category,
        xpReward: a.xpReward,
        coinReward: a.coinReward,
        rarity: a.rarity,
        criteria: a.criteria,
        currentProgress: ua?.progress ?? 0,
        target: (a.criteria as any)?.value ?? 100,
        percentage: ua?.isCompleted ? 100 : Math.min(100, Math.round(((ua?.progress ?? 0) / ((a.criteria as any)?.value ?? 100)) * 100)),
        unlockedAt: ua?.unlockedAt ?? null,
        claimedAt: ua?.claimedAt ?? null,
        isCompleted: ua?.isCompleted ?? false,
      };
    });
  }

  async getRecentUnlocks(userId: string, limit = 10) {
    return this.prisma.userAchievement.findMany({
      where: { userId, isCompleted: true },
      orderBy: { unlockedAt: 'desc' },
      take: limit,
      include: { achievement: true },
    });
  }

  async getStats(userId: string) {
    const [total, unlocked] = await Promise.all([
      this.prisma.achievement.count(),
      this.prisma.userAchievement.count({ where: { userId, isCompleted: true } }),
    ]);

    return {
      total,
      unlocked,
      percentage: total > 0 ? Math.round((unlocked / total) * 100) : 0,
    };
  }

  async claimReward(userId: string, achievementId: string) {
    const achievement = await this.prisma.achievement.findUnique({
      where: { id: achievementId },
    });
    if (!achievement) throw new NotFoundException('Achievement not found');

    const ua = await this.prisma.userAchievement.findUnique({
      where: { userId_achievementId: { userId, achievementId } },
    });
    if (!ua || !ua.isCompleted) throw new BadRequestException('Achievement not completed yet');
    if (ua.claimedAt) throw new BadRequestException('Reward already claimed');

    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: userId },
        data: {
          xp: { increment: achievement.xpReward },
          coins: { increment: achievement.coinReward },
        },
      });
      await tx.xpTransaction.create({
        data: {
          userId,
          amount: achievement.xpReward,
          source: 'achievement_claim',
          description: `Claimed reward for "${achievement.name}"`,
        },
      });
      await tx.coinTransaction.create({
        data: {
          userId,
          amount: achievement.coinReward,
          source: 'achievement_claim',
          description: `Claimed reward for "${achievement.name}"`,
        },
      });
      await tx.userAchievement.update({
        where: { id: ua.id },
        data: { claimedAt: new Date() },
      });
    });

    return {
      xpAwarded: achievement.xpReward,
      coinsAwarded: achievement.coinReward,
      claimedAt: new Date(),
    };
  }

  async checkAndUnlock(
    userId: string,
    result: {
      wpm: number;
      accuracy: number;
      xpEarned: number;
      coinsEarned: number;
      lessonType?: string;
      timeSeconds?: number;
      wordsTyped?: number;
    },
  ) {
    const [user, achievements, userAchievements] = await Promise.all([
      this.prisma.user.findUnique({ where: { id: userId } }),
      this.prisma.achievement.findMany(),
      this.prisma.userAchievement.findMany({ where: { userId } }),
    ]);

    if (!user) throw new NotFoundException('User not found');

    const completedUaMap = new Map(
      userAchievements.filter((ua) => ua.isCompleted).map((ua) => [ua.achievementId, ua]),
    );
    const progressMap = new Map(userAchievements.map((ua) => [ua.achievementId, ua]));

    const newlyCompleted: Array<{ achievement: typeof achievements[0]; xpReward: number; coinReward: number }> = [];

    for (const achievement of achievements) {
      if (completedUaMap.has(achievement.id)) continue;

      const criteria = achievement.criteria as { type: string; condition: string; value: number };
      const currentProgress = progressMap.get(achievement.id)?.progress ?? 0;
      let newProgress = currentProgress;
      let isCompleted = false;

      switch (criteria.type) {
        case 'lessons_completed':
          newProgress = Math.min(criteria.value, await this.prisma.typingResult.count({ where: { userId } }));
          isCompleted = newProgress >= criteria.value;
          break;
        case 'wpm_reached':
          newProgress = Math.max(currentProgress, result.wpm);
          isCompleted = result.wpm >= criteria.value;
          break;
        case 'accuracy_reached':
          newProgress = Math.max(currentProgress, result.accuracy);
          isCompleted = result.accuracy >= criteria.value;
          break;
        case 'streak_reached':
          newProgress = Math.max(currentProgress, user.streak);
          isCompleted = user.streak >= criteria.value;
          break;
        case 'total_xp':
          newProgress = Math.min(criteria.value, user.xp + result.xpEarned);
          isCompleted = user.xp + result.xpEarned >= criteria.value;
          break;
        case 'words_typed':
          newProgress = Math.min(
            criteria.value,
            currentProgress + (result.wordsTyped ?? 0),
          );
          isCompleted = newProgress >= criteria.value;
          break;
        case 'time_typed':
          newProgress = Math.min(
            criteria.value,
            currentProgress + (result.timeSeconds ?? 0),
          );
          isCompleted = newProgress >= criteria.value;
          break;
        default:
          break;
      }

      if (newProgress !== currentProgress) {
        await this.prisma.userAchievement.upsert({
          where: { userId_achievementId: { userId, achievementId: achievement.id } },
          create: { userId, achievementId: achievement.id, progress: newProgress, isCompleted },
          update: { progress: newProgress, ...(isCompleted ? { isCompleted: true, unlockedAt: new Date() } : {}) },
        });
      }

      if (isCompleted && !currentProgress) {
        newlyCompleted.push({ achievement, xpReward: achievement.xpReward, coinReward: achievement.coinReward });
      }
    }

    if (newlyCompleted.length > 0) {
      const totalXp = newlyCompleted.reduce((sum, nc) => sum + nc.xpReward, 0);
      const totalCoins = newlyCompleted.reduce((sum, nc) => sum + nc.coinReward, 0);

      // Mark as claimed automatically for backward compatibility
      for (const nc of newlyCompleted) {
        await this.prisma.userAchievement.updateMany({
          where: { userId, achievementId: nc.achievement.id, isCompleted: true, claimedAt: null },
          data: { claimedAt: new Date() },
        });
      }

      await Promise.all([
        this.prisma.user.update({
          where: { id: userId },
          data: { xp: { increment: totalXp }, coins: { increment: totalCoins } },
        }),
        this.prisma.xpTransaction.create({
          data: { userId, amount: totalXp, source: 'achievement', description: `Unlocked ${newlyCompleted.length} achievement(s)` },
        }),
        this.prisma.coinTransaction.create({
          data: { userId, amount: totalCoins, source: 'achievement', description: `Unlocked ${newlyCompleted.length} achievement(s)` },
        }),
      ]);
    }

    const freshUser = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { xp: true, level: true },
    });

    const levelUp = freshUser ? this.checkLevelUp(freshUser) : null;
    if (levelUp) {
      await this.prisma.user.update({
        where: { id: userId },
        data: { level: levelUp.newLevel },
      });
    }

    return {
      newlyCompleted: newlyCompleted.map((nc) => nc.achievement),
      levelUp,
    };
  }

  private checkLevelUp(user: { level: number; xp: number }) {
    let currentLevel = user.level;
    while (user.xp >= this.xpForLevel(currentLevel + 1)) {
      currentLevel++;
    }
    if (currentLevel > user.level) {
      this.logger.log(`User leveled up from ${user.level} to ${currentLevel}`);
      return { oldLevel: user.level, newLevel: currentLevel };
    }
    return null;
  }

  private xpForLevel(level: number): number {
    if (level <= 1) return 0;
    return 100 * level * (level - 1);
  }

  private getLevelTitle(level: number): string {
    const exact = LEVEL_TITLES[level];
    if (exact) return exact;
    const keys = Object.keys(LEVEL_TITLES).map(Number).sort((a, b) => b - a);
    for (const k of keys) {
      if (level >= k) return LEVEL_TITLES[k];
    }
    return 'Novice Typist';
  }
}
