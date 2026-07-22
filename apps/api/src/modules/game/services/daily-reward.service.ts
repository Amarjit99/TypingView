import { Injectable, NotFoundException, BadRequestException, Inject, Logger } from '@nestjs/common';
import { PRISMA_CLIENT } from '../../../common/modules/prisma.module';
import { PrismaClient } from '@typingmaster/database';

@Injectable()
export class DailyRewardService {
  private readonly logger = new Logger(DailyRewardService.name);

  constructor(@Inject(PRISMA_CLIENT) private prisma: PrismaClient) {}

  async getCalendar(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    const rewards = await this.prisma.dailyReward.findMany({
      orderBy: { day: 'asc' },
    });

    const claimed = await this.prisma.userDailyReward.findMany({
      where: { userId },
    });

    const claimedDays = new Set(claimed.map((c) => c.rewardDay));
    const now = new Date();
    const currentDay = now.getDate();

    // Seed rewards if empty
    if (rewards.length === 0) {
      await this.seedRewards();
      return this.getCalendar(userId);
    }

    return rewards.map((reward) => {
      const isClaimed = claimedDays.has(reward.day);
      const isAvailable = reward.day <= currentDay && !isClaimed;
      const isLocked = reward.day > currentDay;
      const isCurrent = reward.day === currentDay;

      return {
        ...reward,
        isClaimed,
        isAvailable,
        isLocked,
        isCurrent,
      };
    });
  }

  async claimReward(userId: string, day: number) {
    const reward = await this.prisma.dailyReward.findUnique({ where: { day } });
    if (!reward) throw new NotFoundException('Reward not found');

    const existing = await this.prisma.userDailyReward.findUnique({
      where: { userId_rewardDay: { userId, rewardDay: day } },
    });
    if (existing) throw new BadRequestException('Reward already claimed');

    const now = new Date();
    const currentDay = now.getDate();
    if (day > currentDay) throw new BadRequestException('This day is not yet available');

    await this.prisma.$transaction(async (tx) => {
      await tx.userDailyReward.create({
        data: { userId, rewardDay: day },
      });

      const updateData: any = {};
      if (reward.rewardType === 'GOLD') updateData.coins = { increment: reward.rewardAmount };
      else if (reward.rewardType === 'GEMS') updateData.gems = { increment: reward.rewardAmount };
      else if (reward.rewardType === 'XP') updateData.xp = { increment: reward.rewardAmount };

      if (Object.keys(updateData).length > 0) {
        await tx.user.update({ where: { id: userId }, data: updateData });
      }

      if (reward.rewardType === 'XP' || reward.rewardType === 'GOLD') {
        await tx.xpTransaction.create({
          data: { userId, amount: reward.rewardAmount, source: 'daily_reward', referenceId: String(day), description: `Day ${day} reward: ${reward.description}` },
        });
      }
    });

    return { claimed: true, day, reward: { type: reward.rewardType, amount: reward.rewardAmount, description: reward.description } };
  }

  async claimAllAvailable(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    const rewards = await this.prisma.dailyReward.findMany({ orderBy: { day: 'asc' } });

    if (rewards.length === 0) {
      await this.seedRewards();
      return this.claimAllAvailable(userId);
    }

    const claimed = await this.prisma.userDailyReward.findMany({ where: { userId } });
    const claimedDays = new Set(claimed.map((c) => c.rewardDay));

    const now = new Date();
    const currentDay = now.getDate();

    const available = rewards.filter((r) => r.day <= currentDay && !claimedDays.has(r.day));
    const results: any[] = [];

    for (const reward of available) {
      try {
        const result = await this.claimReward(userId, reward.day);
        results.push(result);
      } catch (e) {
        this.logger.warn(`Failed to claim day ${reward.day}: ${(e as Error).message}`);
      }
    }

    return { claimed: results.length, rewards: results, streak: this.calculateStreak(userId, currentDay) };
  }

  private async calculateStreak(userId: string, currentDay: number) {
    const claimed = await this.prisma.userDailyReward.findMany({
      where: { userId },
      orderBy: { rewardDay: 'desc' },
    });

    let streak = 0;
    for (let d = currentDay; d >= 1; d--) {
      if (claimed.some((c) => c.rewardDay === d)) streak++;
      else break;
    }
    return streak;
  }

  private async seedRewards() {
    const existing = await this.prisma.dailyReward.findFirst();
    if (existing) return;

    const rewards = Array.from({ length: 30 }, (_, i) => {
      const day = i + 1;
      let rewardType: string;
      let rewardAmount: number;
      let description: string;
      let isSpecial = false;
      let rewardRef: string | null = null;

      if ([7, 14, 21, 30].includes(day)) {
        isSpecial = true;
        rewardType = 'GEMS';
        rewardAmount = day * 5;
        description = day === 30 ? 'MEGA REWARD! 150 Gems' : `${day * 5} Gems`;
      } else if (day % 5 === 0) {
        rewardType = 'XP';
        rewardAmount = day * 20;
        description = `${day * 20} XP Boost`;
      } else if (day % 3 === 0) {
        rewardType = 'GEMS';
        rewardAmount = day * 2;
        description = `${day * 2} Gems`;
      } else {
        rewardType = 'GOLD';
        rewardAmount = day * 10;
        description = `${day * 10} Gold Coins`;
      }

      return { day, rewardType, rewardAmount, rewardRef, description, isSpecial };
    });

    for (const r of rewards) {
      await this.prisma.dailyReward.create({ data: r });
    }
    this.logger.log('Daily rewards seeded');
  }
}
