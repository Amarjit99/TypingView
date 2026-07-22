import { Injectable, NotFoundException, BadRequestException, Inject, Logger } from '@nestjs/common';
import { PRISMA_CLIENT } from '../../../common/modules/prisma.module';
import { PrismaClient } from '@typingmaster/database';

@Injectable()
export class BattlePassService {
  private readonly logger = new Logger(BattlePassService.name);

  constructor(@Inject(PRISMA_CLIENT) private prisma: PrismaClient) {}

  async getCurrentSeason() {
    return this.prisma.battlePassSeason.findFirst({
      where: { isActive: true },
      include: { userProgress: false },
    });
  }

  async getMyProgress(userId: string) {
    const season = await this.getCurrentSeason();
    if (!season) return null;

    const progress = await this.prisma.battlePassUserProgress.findUnique({
      where: { seasonId_userId: { seasonId: season.id, userId } },
    });

    if (!progress) {
      return this.prisma.battlePassUserProgress.create({
        data: { seasonId: season.id, userId, tier: 1, xp: 0 },
      });
    }

    return progress;
  }

  async addXp(userId: string, amount: number) {
    const season = await this.getCurrentSeason();
    if (!season) return null;

    const progress = await this.getMyProgress(userId);
    let newXp = progress.xp + amount;
    let newTier = progress.tier;

    while (newXp >= 100 && newTier < season.tierCount) {
      newXp -= 100;
      newTier++;
    }

    return this.prisma.battlePassUserProgress.update({
      where: { id: progress.id },
      data: { xp: newXp, tier: newTier },
    });
  }

  async claimReward(userId: string, tier: number) {
    const season = await this.getCurrentSeason();
    if (!season) throw new NotFoundException('No active season');

    const progress = await this.getMyProgress(userId);
    if (progress.tier < tier) throw new BadRequestException('Tier not reached yet');

    const claimed = (progress.claimedTiers as number[]) || [];
    if (claimed.includes(tier)) throw new BadRequestException('Already claimed');

    const rewards = progress.isPremium
      ? (season.premiumRewards as any[])
      : (season.freeRewards as any[]);
    const reward = rewards.find((r: any) => r.tier === tier);

    if (!reward) throw new BadRequestException('No reward for this tier');

    await this.grantReward(userId, reward);

    return this.prisma.battlePassUserProgress.update({
      where: { id: progress.id },
      data: { claimedTiers: [...claimed, tier] },
    });
  }

  async purchasePremium(userId: string) {
    const season = await this.getCurrentSeason();
    if (!season) throw new NotFoundException('No active season');

    const progress = await this.getMyProgress(userId);
    if (progress.isPremium) throw new BadRequestException('Already premium');

    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');
    if (user.coins < season.priceGems) {
      throw new BadRequestException('Not enough gems');
    }

    await this.prisma.user.update({
      where: { id: userId },
      data: { coins: { decrement: season.priceGems } },
    });

    return this.prisma.battlePassUserProgress.update({
      where: { id: progress.id },
      data: { isPremium: true },
    });
  }

  async getLeaderboard(seasonId?: string, limit = 50) {
    const season = seasonId
      ? await this.prisma.battlePassSeason.findUnique({ where: { id: seasonId } })
      : await this.getCurrentSeason();

    if (!season) throw new NotFoundException('Season not found');

    const progress = await this.prisma.battlePassUserProgress.findMany({
      where: { seasonId: season.id },
      orderBy: [{ tier: 'desc' }, { xp: 'desc' }],
      take: limit,
      include: {
        user: {
          select: { id: true, username: true, displayName: true, avatarUrl: true },
        },
      },
    });

    return progress.map((p, i) => ({
      rank: i + 1,
      userId: p.user.id,
      username: p.user.username,
      displayName: p.user.displayName,
      avatarUrl: p.user.avatarUrl,
      tier: p.tier,
      xp: p.xp,
      isPremium: p.isPremium,
    }));
  }

  private async grantReward(userId: string, reward: any) {
    switch (reward.type) {
      case 'GOLD':
        await this.prisma.user.update({
          where: { id: userId },
          data: { coins: { increment: reward.amount } },
        });
        break;
      case 'GEMS':
        await this.prisma.user.update({
          where: { id: userId },
          data: { coins: { increment: reward.amount } },
        });
        break;
      case 'XP':
        await this.prisma.user.update({
          where: { id: userId },
          data: { totalXp: { increment: reward.amount } },
        });
        break;
      case 'POWER_UP':
        await this.prisma.userPowerUp.upsert({
          where: { userId_powerUpId: { userId, powerUpId: reward.refId } },
          update: { quantity: { increment: 1 } },
          create: { userId, powerUpId: reward.refId, quantity: 1 },
        });
        break;
      case 'SKIN':
        await this.prisma.userSkin.upsert({
          where: { userId_skinId: { userId, skinId: reward.refId } },
          update: {},
          create: { userId, skinId: reward.refId },
        });
        break;
    }
  }
}
