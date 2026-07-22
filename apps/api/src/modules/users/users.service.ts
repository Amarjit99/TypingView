import { Injectable, NotFoundException, Inject } from '@nestjs/common';
import { PRISMA_CLIENT } from '../../common/modules/prisma.module';
import { PrismaClient } from '@typingmaster/database';
import { UpdateUserInput, UpdateSettingsInput } from '@typingmaster/types';

@Injectable()
export class UsersService {
  constructor(@Inject(PRISMA_CLIENT) private prisma: PrismaClient) {}

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        username: true,
        displayName: true,
        avatarUrl: true,
        bio: true,
        role: true,
        xp: true,
        coins: true,
        level: true,
        streak: true,
        longestStreak: true,
        totalLessons: true,
        totalTimeTyped: true,
        averageWpm: true,
        averageAccuracy: true,
        bestWpm: true,
        bestAccuracy: true,
        keyboardLayout: true,
        createdAt: true,
        settings: true,
      },
    });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async updateProfile(userId: string, input: UpdateUserInput) {
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: input,
      select: {
        id: true,
        username: true,
        displayName: true,
        avatarUrl: true,
        bio: true,
        keyboardLayout: true,
      },
    });
    return user;
  }

  async getSettings(userId: string) {
    let settings = await this.prisma.userSettings.findUnique({ where: { userId } });
    if (!settings) {
      settings = await this.prisma.userSettings.create({ data: { userId } });
    }
    return settings;
  }

  async updateSettings(userId: string, input: UpdateSettingsInput) {
    const settings = await this.prisma.userSettings.upsert({
      where: { userId },
      create: { userId, ...input },
      update: input,
    });
    return settings;
  }

  async getPublicProfile(usernameOrId: string) {
    const user = await this.prisma.user.findFirst({
      where: {
        OR: [{ username: usernameOrId }, { id: usernameOrId }],
        deletedAt: null,
      },
      select: {
        id: true,
        username: true,
        displayName: true,
        avatarUrl: true,
        bio: true,
        role: true,
        xp: true,
        level: true,
        streak: true,
        averageWpm: true,
        averageAccuracy: true,
        bestWpm: true,
        bestAccuracy: true,
        totalLessons: true,
        createdAt: true,
      },
    });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async getEnhancedProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        settings: true,
        _count: { select: { typingResults: true, friends: true, achievements: true } },
      },
    });
    if (!user) throw new NotFoundException('User not found');

    const recentResults = await this.prisma.typingResult.findMany({
      where: { userId },
      orderBy: { completedAt: 'desc' },
      take: 30,
      select: { wpm: true, accuracy: true, completedAt: true, timeSeconds: true, lessonType: true, xpEarned: true },
    });

    const bestResults = await this.prisma.typingResult.findMany({
      where: { userId },
      orderBy: { wpm: 'desc' },
      take: 3,
      select: { wpm: true, accuracy: true, lessonType: true, xpEarned: true, completedAt: true },
    });

    const achievements = await this.prisma.userAchievement.findMany({
      where: { userId },
      include: { achievement: true },
      orderBy: { unlockedAt: 'desc' },
    });

    const skins = await this.prisma.userSkin.findMany({
      where: { userId, isEquipped: true },
      include: { skin: true },
    });

    const xpForNext = (user.level + 1) * 100;
    const xpInCurrent = user.level * 100;

    return {
      profile: user,
      stats: {
        averageWpm: user.averageWpm,
        averageAccuracy: user.averageAccuracy,
        bestWpm: user.bestWpm,
        bestAccuracy: user.bestAccuracy,
        totalSessions: user.totalLessons,
        totalTime: user.totalTimeTyped,
        xp: user.xp,
        xpForNext,
        xpProgress: ((user.xp - xpInCurrent) / (xpForNext - xpInCurrent)) * 100,
        level: user.level,
        streak: user.streak,
        coins: user.coins,
        characterClass: user.characterClass,
        trophies: achievements.filter((a) => a.isCompleted).length,
        totalAchievements: await this.prisma.achievement.count(),
      },
      recentHistory: recentResults,
      bestResults,
      achievements: achievements.map((ua) => ({
        id: ua.id,
        name: ua.achievement.name,
        description: ua.achievement.description,
        icon: ua.achievement.icon,
        category: ua.achievement.category,
        xpReward: ua.achievement.xpReward,
        progress: ua.progress,
        isCompleted: ua.isCompleted,
        unlockedAt: ua.unlockedAt,
        rarity: ua.achievement.rarity,
      })),
      equippedSkins: skins.map((us) => ({
        id: us.skin.id,
        name: us.skin.name,
        type: us.skin.type,
        rarity: us.skin.rarity,
        colorPrimary: us.skin.colorPrimary,
        imageUrl: us.skin.imageUrl,
      })),
      social: {
        friendCount: user._count.friends,
        leagues: await this.prisma.leagueMember.count({ where: { userId } }),
        challengesWon: await this.prisma.friendChallenge.count({ where: { winnerId: userId } }),
        challengesLost: await this.prisma.friendChallenge.count({
          where: { OR: [{ fromUserId: userId }, { toUserId: userId }], status: 'COMPLETED', winnerId: { not: userId } },
        }),
      },
    };
  }

  async getHistory(
    userId: string,
    params: { type?: string; page?: number; limit?: number },
  ) {
    const { type, page = 1, limit = 20 } = params;
    const where: any = { userId };
    if (type) where.lessonType = type;

    const [results, total] = await Promise.all([
      this.prisma.typingResult.findMany({
        where,
        orderBy: { completedAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        select: {
          id: true,
          wpm: true,
          accuracy: true,
          timeSeconds: true,
          lessonType: true,
          difficulty: true,
          xpEarned: true,
          coinsEarned: true,
          completedAt: true,
        },
      }),
      this.prisma.typingResult.count({ where }),
    ]);

    return {
      data: results,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async deleteAccount(userId: string): Promise<void> {
    await this.prisma.user.update({
      where: { id: userId },
      data: { deletedAt: new Date() },
    });
  }
}
