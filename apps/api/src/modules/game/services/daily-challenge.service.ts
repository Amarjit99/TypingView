import { Injectable, Inject, Logger } from '@nestjs/common';
import { PRISMA_CLIENT } from '../../../common/modules/prisma.module';

@Injectable()
export class DailyChallengeService {
  private readonly logger = new Logger(DailyChallengeService.name);

  constructor(@Inject(PRISMA_CLIENT) private prisma: any) {}

  async seedDailyChallenges() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const existing = await this.prisma.dailyChallenge.findFirst({
      where: { day: today },
    });
    if (existing) return;

    const challenges = [
      { type: 'WPM_TARGET', title: 'Speed Demon', description: 'Reach 80 WPM in any mode', target: 80, rewardGold: 50, rewardGems: 5, rewardXp: 100 },
      { type: 'ACCURACY_TARGET', title: 'Perfect Aim', description: 'Achieve 98% accuracy in a session', target: 98, rewardGold: 50, rewardGems: 5, rewardXp: 100 },
      { type: 'STREAK_TARGET', title: 'On Fire', description: 'Get a 20-word streak', target: 20, rewardGold: 30, rewardGems: 3, rewardXp: 75 },
      { type: 'TOTAL_XP', title: 'XP Grind', description: 'Earn 500 XP today', target: 500, rewardGold: 100, rewardGems: 10, rewardXp: 200 },
      { type: 'GAME_TYPE', title: 'Arena Fighter', description: 'Complete 3 arena matches', target: 3, rewardGold: 75, rewardGems: 8, rewardXp: 150 },
    ];

    for (let i = 0; i < challenges.length; i++) {
      await this.prisma.dailyChallenge.create({
        data: { day: today, ...challenges[i] },
      });
    }

    this.logger.log('Daily challenges seeded');
  }

  async getTodayChallenges(userId: string) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let challenges = await this.prisma.dailyChallenge.findMany({
      where: { day: today, isActive: true },
    });

    if (challenges.length === 0) {
      await this.seedDailyChallenges();
      challenges = await this.prisma.dailyChallenge.findMany({
        where: { day: today, isActive: true },
      });
    }

    const progress = await this.prisma.dailyChallengeProgress.findMany({
      where: { userId, challengeId: { in: challenges.map((c: any) => c.id) } },
    });

    return challenges.map((c: any) => {
      const p = progress.find((p: any) => p.challengeId === c.id);
      return {
        ...c,
        progress: p?.progress || 0,
        completed: p?.completed || false,
        claimed: p?.claimed || false,
        percentage: Math.min(100, Math.round(((p?.progress || 0) / c.target) * 100)),
      };
    });
  }

  async updateProgress(userId: string, type: string, amount: number) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    await this.seedDailyChallenges();

    const challenges = await this.prisma.dailyChallenge.findMany({
      where: { day: today, type, isActive: true },
    });

    for (const challenge of challenges) {
      const existing = await this.prisma.dailyChallengeProgress.findUnique({
        where: { challengeId_userId: { challengeId: challenge.id, userId } },
      });

      const newProgress = Math.min(challenge.target, (existing?.progress || 0) + amount);
      const completed = newProgress >= challenge.target;

      await this.prisma.dailyChallengeProgress.upsert({
        where: { challengeId_userId: { challengeId: challenge.id, userId } },
        update: { progress: newProgress, completed, updatedAt: new Date() },
        create: { challengeId: challenge.id, userId, progress: newProgress, completed },
      });
    }
  }

  async claimReward(userId: string, challengeId: string) {
    const progress = await this.prisma.dailyChallengeProgress.findUnique({
      where: { challengeId_userId: { challengeId, userId } },
    });

    if (!progress || !progress.completed) throw new Error('Challenge not completed');
    if (progress.claimed) throw new Error('Already claimed');

    const challenge = await this.prisma.dailyChallenge.findUnique({ where: { id: challengeId } });

    await this.prisma.user.update({
      where: { id: userId },
      data: {
        gold: { increment: challenge.rewardGold },
        gems: { increment: challenge.rewardGems },
        totalXp: { increment: challenge.rewardXp },
      },
    });

    await this.prisma.xpTransaction.create({
      data: { userId, amount: challenge.rewardXp, source: 'daily_challenge', referenceId: challengeId, description: `Reward for: ${challenge.title}` },
    });

    await this.prisma.coinTransaction.create({
      data: { userId, amount: challenge.rewardGold, source: 'daily_challenge', referenceId: challengeId, description: `Reward for: ${challenge.title}` },
    });

    return this.prisma.dailyChallengeProgress.update({
      where: { id: progress.id },
      data: { claimed: true },
    });
  }
}