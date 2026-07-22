import { Injectable, NotFoundException, BadRequestException, Inject } from '@nestjs/common';
import { PRISMA_CLIENT } from '../../../common/modules/prisma.module';
import { PrismaClient } from '@typingmaster/database';

@Injectable()
export class ReferralService {
  constructor(@Inject(PRISMA_CLIENT) private prisma: PrismaClient) {}

  async getMyReferralCode(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');
    if (!user.referralCode) {
      const code = `${user.username}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
      await this.prisma.user.update({ where: { id: userId }, data: { referralCode: code } });
      return code;
    }
    return user.referralCode;
  }

  async getReferralStats(userId: string) {
    const referred = await this.prisma.user.findMany({
      where: { referredBy: userId },
      select: { id: true, username: true, displayName: true, createdAt: true, characterLevel: true },
      orderBy: { createdAt: 'desc' },
    });

    let rewards = [];
    try {
      rewards = await this.prisma.referralReward.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
      });
    } catch { }

    const referralCode = await this.getMyReferralCode(userId);
    const totalReferred = referred.length;

    const milestones = [
      { required: 3, reward: 'Rare Skin Box', claimed: totalReferred >= 3 },
      { required: 5, reward: '500 Gold + Power-up Bundle', claimed: totalReferred >= 5 },
      { required: 10, reward: 'Legendary Skin', claimed: totalReferred >= 10 },
    ];

    const nextMilestone = milestones.find((m) => !m.claimed);

    return {
      totalReferred,
      referredUsers: referred,
      rewards,
      referralCode,
      milestones,
      nextMilestone,
      progressToNext: nextMilestone ? totalReferred / nextMilestone.required : 1,
    };
  }

  async claimReferralReward(userId: string, rewardId: string) {
    let reward;
    try {
      reward = await this.prisma.referralReward.findUnique({ where: { id: rewardId } });
    } catch { }
    if (!reward || reward.userId !== userId || reward.claimedAt) {
      throw new BadRequestException('Invalid reward');
    }

    await this.prisma.user.update({
      where: { id: userId },
      data: {
        gold: { increment: reward.gold },
        gems: { increment: reward.gems || 0 },
        totalXp: { increment: reward.xp || 0 },
      },
    });

    return this.prisma.referralReward.update({
      where: { id: rewardId },
      data: { claimedAt: new Date() },
    });
  }

  async processReferral(referralCode: string, newUserId: string) {
    const referrer = await this.prisma.user.findFirst({ where: { referralCode } });
    if (!referrer || referrer.id === newUserId) return;

    await this.prisma.user.update({
      where: { id: newUserId },
      data: { referredBy: referrer.id },
    });

    try {
      await this.prisma.referralReward.create({
        data: {
          userId: referrer.id,
          referredUserId: newUserId,
          type: 'FRIEND_JOINED',
          gold: 100,
          gems: 10,
          xp: 200,
        },
      });
    } catch { }

    await this.prisma.user.update({
      where: { id: newUserId },
      data: { gold: { increment: 50 }, gems: { increment: 5 } },
    });
  }
}
