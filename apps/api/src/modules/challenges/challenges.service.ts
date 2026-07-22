import { Injectable, NotFoundException, BadRequestException, Inject, Logger } from '@nestjs/common';
import { PRISMA_CLIENT } from '../../common/modules/prisma.module';
import { PrismaClient } from '@typingmaster/database';

@Injectable()
export class ChallengesService {
  private readonly logger = new Logger(ChallengesService.name);

  constructor(@Inject(PRISMA_CLIENT) private prisma: PrismaClient) {}

  async getActiveChallenges(userId: string) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [challenges, userProgress] = await Promise.all([
      this.prisma.dailyChallenge.findMany({
        where: { day: today, isActive: true },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.dailyChallengeProgress.findMany({
        where: { userId },
      }),
    ]);

    const ucMap = new Map(userProgress.map((uc) => [uc.challengeId, uc]));

    return challenges.map((c) => ({
      ...c,
      progress: ucMap.get(c.id)?.progress ?? 0,
      completed: ucMap.get(c.id)?.completed ?? false,
      claimed: ucMap.get(c.id)?.claimed ?? false,
      percentage: Math.min(100, Math.round(((ucMap.get(c.id)?.progress ?? 0) / c.target) * 100)),
    }));
  }

  async getUserChallenges(userId: string) {
    return this.prisma.dailyChallengeProgress.findMany({
      where: { userId },
      include: { challenge: true },
      orderBy: { challenge: { createdAt: 'desc' } },
    });
  }

  async claimReward(userId: string, challengeId: string) {
    const userProgress = await this.prisma.dailyChallengeProgress.findUnique({
      where: { challengeId_userId: { challengeId, userId } },
      include: { challenge: true },
    });

    if (!userProgress) throw new NotFoundException('Challenge not found');
    if (!userProgress.completed) throw new BadRequestException('Challenge not yet completed');
    if (userProgress.claimed) throw new BadRequestException('Reward already claimed');

    const c = userProgress.challenge;

    await this.prisma.$transaction([
      this.prisma.dailyChallengeProgress.update({
        where: { id: userProgress.id },
        data: { claimed: true },
      }),
      this.prisma.user.update({
        where: { id: userId },
        data: {
          gold: { increment: c.rewardGold },
          gems: { increment: c.rewardGems },
          totalXp: { increment: c.rewardXp },
          xp: { increment: c.rewardXp },
          coins: { increment: c.rewardGold },
        },
      }),
      this.prisma.xpTransaction.create({
        data: { userId, amount: c.rewardXp, source: 'challenge', referenceId: challengeId, description: `Reward for challenge: ${c.title}` },
      }),
      this.prisma.coinTransaction.create({
        data: { userId, amount: c.rewardGold, source: 'challenge', referenceId: challengeId, description: `Reward for challenge: ${c.title}` },
      }),
    ]);

    return { claimed: true, rewards: { gold: c.rewardGold, gems: c.rewardGems, xp: c.rewardXp } };
  }

  async updateProgress(
    userId: string,
    result: {
      wpm: number;
      accuracy: number;
      xpEarned: number;
      timeSeconds?: number;
      wordsTyped?: number;
    },
  ) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const activeChallenges = await this.prisma.dailyChallenge.findMany({
      where: { day: today, isActive: true },
    });

    if (activeChallenges.length === 0) return { updated: [] as string[] };

    const userProgress = await this.prisma.dailyChallengeProgress.findMany({
      where: { userId, challengeId: { in: activeChallenges.map((c) => c.id) } },
    });
    const ucMap = new Map(userProgress.map((uc) => [uc.challengeId, uc]));

    const completed: string[] = [];

    for (const challenge of activeChallenges) {
      const existing = ucMap.get(challenge.id);
      if (existing?.completed && existing?.claimed) continue;

      const currentProgress = existing?.progress ?? 0;
      let newProgress = currentProgress;

      switch (challenge.type) {
        case 'WPM_TARGET':
          newProgress = Math.max(currentProgress, result.wpm);
          break;
        case 'ACCURACY_TARGET':
          newProgress = Math.max(currentProgress, Math.round(result.accuracy));
          break;
        case 'TOTAL_XP':
          newProgress = currentProgress + result.xpEarned;
          break;
        case 'GAME_TYPE':
          newProgress = currentProgress + 1;
          break;
        case 'STREAK_TARGET':
          newProgress = Math.max(currentProgress, result.wordsTyped ?? 0);
          break;
        default:
          break;
      }

      const isNowCompleted = newProgress >= challenge.target;

      if (newProgress !== currentProgress || (isNowCompleted && !existing?.completed)) {
        await this.prisma.dailyChallengeProgress.upsert({
          where: { challengeId_userId: { challengeId: challenge.id, userId } },
          create: { userId, challengeId: challenge.id, progress: newProgress, completed: isNowCompleted },
          update: { progress: newProgress, ...(isNowCompleted && !existing?.completed ? { completed: true } : {}) },
        });
      }

      if (isNowCompleted && !existing?.completed) {
        completed.push(challenge.id);
      }
    }

    return { updated: completed };
  }

  async createDailyChallenges() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const existing = await this.prisma.dailyChallenge.findFirst({
      where: { day: today, isActive: true },
    });
    if (existing) return;

    const challenges = [
      { type: 'WPM_TARGET', title: 'Speed Demon', description: 'Reach 80 WPM in any mode', target: 80, rewardGold: 50, rewardGems: 5, rewardXp: 100 },
      { type: 'ACCURACY_TARGET', title: 'Perfect Aim', description: 'Achieve 98% accuracy in a session', target: 98, rewardGold: 50, rewardGems: 5, rewardXp: 100 },
      { type: 'STREAK_TARGET', title: 'On Fire', description: 'Get a 20-word streak', target: 20, rewardGold: 30, rewardGems: 3, rewardXp: 75 },
      { type: 'TOTAL_XP', title: 'XP Grind', description: 'Earn 500 XP today', target: 500, rewardGold: 100, rewardGems: 10, rewardXp: 200 },
      { type: 'GAME_TYPE', title: 'Arena Fighter', description: 'Complete 3 arena matches', target: 3, rewardGold: 75, rewardGems: 8, rewardXp: 150 },
    ];

    for (const c of challenges) {
      await this.prisma.dailyChallenge.create({
        data: { day: today, ...c },
      });
    }
    this.logger.log('Daily challenges created');
  }

  async createWeeklyChallenges() {
    // Weekly challenges use the same model, with different date range
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const endOfWeek = new Date(today);
    endOfWeek.setDate(endOfWeek.getDate() + 7);

    const existing = await this.prisma.dailyChallenge.findFirst({
      where: { day: { gte: today, lt: endOfWeek }, type: 'WPM_TARGET' },
    });
    if (existing) return;

    const multiplier = 5;
    const challenges = [
      { type: 'WPM_TARGET', title: 'Speed Demon', description: 'Type at 80+ WPM this week', target: 80, rewardGold: 250 * multiplier, rewardGems: 25 * multiplier, rewardXp: 500 * multiplier },
      { type: 'ACCURACY_TARGET', title: 'Perfect Week', description: 'Maintain 98%+ accuracy this week', target: 98, rewardGold: 200 * multiplier, rewardGems: 20 * multiplier, rewardXp: 400 * multiplier },
      { type: 'TOTAL_XP', title: 'XP Grind', description: 'Earn 5000 XP this week', target: 5000, rewardGold: 500 * multiplier, rewardGems: 50 * multiplier, rewardXp: 1000 * multiplier },
      { type: 'GAME_TYPE', title: 'Arena Champion', description: 'Complete 15 arena matches', target: 15, rewardGold: 375 * multiplier, rewardGems: 40 * multiplier, rewardXp: 750 * multiplier },
    ];

    for (const c of challenges) {
      await this.prisma.dailyChallenge.create({
        data: { day: today, ...c },
      });
    }
    this.logger.log('Weekly challenges created');
  }

  async expireOldChallenges() {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    yesterday.setHours(23, 59, 59, 999);

    await this.prisma.dailyChallenge.updateMany({
      where: { day: { lt: yesterday }, isActive: true },
      data: { isActive: false },
    });
  }
}