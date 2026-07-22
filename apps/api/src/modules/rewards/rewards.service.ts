import { Injectable, NotFoundException, Inject, Logger, ForbiddenException, BadRequestException } from '@nestjs/common';
import { PRISMA_CLIENT } from '../../common/modules/prisma.module';
import { PrismaClient } from '@typingmaster/database';

@Injectable()
export class RewardsService {
  private readonly logger = new Logger(RewardsService.name);

  constructor(@Inject(PRISMA_CLIENT) private prisma: PrismaClient) {}

  async getSpinWheelConfig(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { level: true },
    });
    if (!user) throw new NotFoundException('User not found');

    const rewards = await this.prisma.spinWheelReward.findMany({
      where: { isActive: true, minLevel: { lte: user.level } },
    });

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const spinsToday = await this.prisma.spinWheelSpin.count({
      where: { userId, isFreeSpin: true, createdAt: { gte: today, lt: tomorrow } },
    });

    const maxFreeSpins = 3;
    const remainingFreeSpins = Math.max(0, maxFreeSpins - spinsToday);

    return { rewards, remainingFreeSpins, maxFreeSpins };
  }

  async spin(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, level: true },
    });
    if (!user) throw new NotFoundException('User not found');

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const spinsToday = await this.prisma.spinWheelSpin.count({
      where: { userId, isFreeSpin: true, createdAt: { gte: today, lt: tomorrow } },
    });

    if (spinsToday >= 3) {
      throw new ForbiddenException('No free spins remaining today');
    }

    const rewards = await this.prisma.spinWheelReward.findMany({
      where: { isActive: true, minLevel: { lte: user.level } },
    });

    if (rewards.length === 0) {
      throw new BadRequestException('No rewards available');
    }

    const totalWeight = rewards.reduce((sum, r) => sum + r.weight, 0);
    let random = Math.random() * totalWeight;
    let selectedReward = rewards[0];

    for (const reward of rewards) {
      random -= reward.weight;
      if (random <= 0) {
        selectedReward = reward;
        break;
      }
    }

    const earnedXp = selectedReward.type === 'xp' ? parseInt(selectedReward.value, 10) || 0 : 0;
    const earnedCoins = selectedReward.type === 'coins' ? parseInt(selectedReward.value, 10) || 0 : 0;
    const earnedBadgeId = selectedReward.type === 'badge' ? selectedReward.value : null;

    await this.prisma.$transaction(async (tx) => {
      await tx.spinWheelSpin.create({
        data: {
          userId,
          rewardId: selectedReward.id,
          earnedXp,
          earnedCoins,
          earnedBadgeId: earnedBadgeId || null,
          isFreeSpin: true,
        },
      });

      if (earnedXp > 0 || earnedCoins > 0) {
        await tx.user.update({
          where: { id: userId },
          data: {
            xp: earnedXp > 0 ? { increment: earnedXp } : undefined,
            coins: earnedCoins > 0 ? { increment: earnedCoins } : undefined,
          },
        });
      }
      if (earnedXp > 0) {
        await tx.xpTransaction.create({
          data: { userId, amount: earnedXp, source: 'spin_wheel', referenceId: selectedReward.id, description: `Spin wheel reward: ${selectedReward.label}` },
        });
      }
      if (earnedCoins > 0) {
        await tx.coinTransaction.create({
          data: { userId, amount: earnedCoins, source: 'spin_wheel', referenceId: selectedReward.id, description: `Spin wheel reward: ${selectedReward.label}` },
        });
      }
    });

    return { reward: selectedReward, earnedXp, earnedCoins };
  }

  async getTreasureBoxes(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { level: true },
    });
    if (!user) throw new NotFoundException('User not found');

    return this.prisma.treasureBox.findMany({
      where: { isActive: true, minLevel: { lte: user.level } },
    });
  }

  async openTreasureBox(userId: string, treasureBoxId: string) {
    const [user, treasureBox] = await Promise.all([
      this.prisma.user.findUnique({ where: { id: userId } }),
      this.prisma.treasureBox.findUnique({ where: { id: treasureBoxId } }),
    ]);
    if (!user) throw new NotFoundException('User not found');
    if (!treasureBox || !treasureBox.isActive) throw new NotFoundException('Treasure box not found');

    if (treasureBox.costCoins > 0 && user.coins < treasureBox.costCoins) {
      throw new ForbiddenException('Not enough coins');
    }

    const rewards = treasureBox.rewards as Array<{ type: string; value: string; label: string }>;
    const earnedRewards: Array<{ type: string; value: string; label: string }> = [];

    let totalXp = 0;
    let totalCoins = 0;

    for (const reward of rewards) {
      if (reward.type === 'xp') {
        const xp = parseInt(reward.value, 10) || 0;
        totalXp += xp;
        earnedRewards.push(reward);
      } else if (reward.type === 'coins') {
        const coins = parseInt(reward.value, 10) || 0;
        totalCoins += coins;
        earnedRewards.push(reward);
      } else {
        earnedRewards.push(reward);
      }
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.userTreasureBox.create({
        data: {
          userId,
          treasureBoxId,
          earnedRewards: earnedRewards,
        },
      });

      if (treasureBox.costCoins > 0) {
        await tx.user.update({
          where: { id: userId },
          data: { coins: { decrement: treasureBox.costCoins } },
        });
        await tx.coinTransaction.create({
          data: { userId, amount: -treasureBox.costCoins, source: 'treasure_box_purchase', referenceId: treasureBox.id, description: `Purchased ${treasureBox.name}` },
        });
      }

      if (totalXp > 0 || totalCoins > 0) {
        await tx.user.update({
          where: { id: userId },
          data: {
            xp: totalXp > 0 ? { increment: totalXp } : undefined,
            coins: totalCoins > 0 ? { increment: totalCoins } : undefined,
          },
        });
      }
      if (totalXp > 0) {
        await tx.xpTransaction.create({
          data: { userId, amount: totalXp, source: 'treasure_box', referenceId: treasureBox.id, description: `Opened ${treasureBox.name}` },
        });
      }
      if (totalCoins > 0) {
        await tx.coinTransaction.create({
          data: { userId, amount: totalCoins, source: 'treasure_box', referenceId: treasureBox.id, description: `Opened ${treasureBox.name}` },
        });
      }
    });

    return { earnedRewards };
  }

  async getRanks() {
    return this.prisma.rank.findMany({ orderBy: { order: 'asc' } });
  }

  async getMyRank(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, xp: true, level: true, averageWpm: true },
    });
    if (!user) throw new NotFoundException('User not found');

    const ranks = await this.prisma.rank.findMany({
      orderBy: { order: 'asc' },
    });

    let currentRank: any = null;
    let nextRank: any = null;

    for (let i = ranks.length - 1; i >= 0; i--) {
      const r = ranks[i];
      if (
        user.level >= r.minLevel &&
        user.xp >= r.minXp &&
        (r.minWpm === null || user.averageWpm >= r.minWpm)
      ) {
        currentRank = r;
        nextRank = ranks[i + 1] || null;
        break;
      }
    }

    const userRanks = await this.prisma.userRank.findMany({
      where: { userId },
      include: { rank: true },
      orderBy: { earnedAt: 'desc' },
    });

    return {
      currentRank,
      nextRank,
      userRanks: userRanks.map((ur) => ur.rank),
    };
  }

  async getTitles() {
    return this.prisma.title.findMany({
      where: { isActive: true },
    });
  }

  async getUserTitles(userId: string) {
    const userTitles = await this.prisma.userTitle.findMany({
      where: { userId },
      include: { title: true },
      orderBy: { earnedAt: 'desc' },
    });

    return userTitles.map((ut) => ({
      ...ut.title,
      isActive: ut.isActive,
      earnedAt: ut.earnedAt,
    }));
  }

  async equipTitle(userId: string, titleId: string) {
    const title = await this.prisma.title.findUnique({ where: { id: titleId } });
    if (!title || !title.isActive) throw new NotFoundException('Title not found');

    const userTitle = await this.prisma.userTitle.findUnique({
      where: { userId_titleId: { userId, titleId } },
    });
    if (!userTitle) throw new ForbiddenException('Title not earned yet');

    await this.prisma.$transaction(async (tx) => {
      await tx.userTitle.updateMany({
        where: { userId, isActive: true },
        data: { isActive: false },
      });
      await tx.userTitle.update({
        where: { id: userTitle.id },
        data: { isActive: true },
      });
    });

    return { equipped: true, title: title.name };
  }

  async getEarnings(userId: string, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const [xpTransactions, coinTransactions] = await Promise.all([
      this.prisma.xpTransaction.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.coinTransaction.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
    ]);

    const items = [
      ...xpTransactions.map((t) => ({ ...t, type: 'xp' as const })),
      ...coinTransactions.map((t) => ({ ...t, type: 'coin' as const })),
    ].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

    return { items, page, limit };
  }
}
