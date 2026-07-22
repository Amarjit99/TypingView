import { Injectable, Inject, NotFoundException, BadRequestException, ForbiddenException, Logger } from '@nestjs/common';
import { PRISMA_CLIENT } from '../../../common/modules/prisma.module';
import { PrismaClient } from '@typingmaster/database';

@Injectable()
export class FriendChallengeService {
  private readonly logger = new Logger(FriendChallengeService.name);

  constructor(@Inject(PRISMA_CLIENT) private prisma: PrismaClient) {}

  async createChallenge(fromUserId: string, toUserId: string, type: string, wager: number = 0) {
    if (fromUserId === toUserId) {
      throw new BadRequestException('Cannot challenge yourself');
    }

    const friend = await this.prisma.friend.findFirst({
      where: {
        OR: [
          { userId: fromUserId, friendId: toUserId },
          { userId: toUserId, friendId: fromUserId },
        ],
        status: 'ACCEPTED',
      },
    });

    if (!friend) {
      throw new BadRequestException('Users must be friends to challenge');
    }

    const pending = await this.prisma.friendChallenge.findFirst({
      where: {
        OR: [
          { fromUserId, toUserId, status: 'PENDING' },
          { fromUserId: toUserId, toUserId: fromUserId, status: 'PENDING' },
        ],
      },
    });

    if (pending) {
      throw new BadRequestException('There is already a pending challenge between you');
    }

    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

    const challenge = await this.prisma.friendChallenge.create({
      data: {
        fromUserId,
        toUserId,
        type: type as any,
        wager,
        expiresAt,
      },
      include: {
        fromUser: { select: { id: true, username: true, displayName: true, avatarUrl: true, level: true } },
        toUser: { select: { id: true, username: true, displayName: true, avatarUrl: true, level: true } },
      },
    });

    return challenge;
  }

  async acceptChallenge(userId: string, challengeId: string) {
    const challenge = await this.prisma.friendChallenge.findUnique({ where: { id: challengeId } });

    if (!challenge) throw new NotFoundException('Challenge not found');
    if (challenge.toUserId !== userId) throw new ForbiddenException('This challenge is not for you');
    if (challenge.status !== 'PENDING') throw new BadRequestException('Challenge is no longer pending');
    if (challenge.expiresAt < new Date()) throw new BadRequestException('Challenge has expired');

    return this.prisma.friendChallenge.update({
      where: { id: challengeId },
      data: { status: 'ACCEPTED' },
      include: {
        fromUser: { select: { id: true, username: true, displayName: true, avatarUrl: true, level: true } },
        toUser: { select: { id: true, username: true, displayName: true, avatarUrl: true, level: true } },
      },
    });
  }

  async declineChallenge(userId: string, challengeId: string) {
    const challenge = await this.prisma.friendChallenge.findUnique({ where: { id: challengeId } });

    if (!challenge) throw new NotFoundException('Challenge not found');
    if (challenge.toUserId !== userId) throw new ForbiddenException('This challenge is not for you');
    if (challenge.status !== 'PENDING') throw new BadRequestException('Challenge is no longer pending');

    return this.prisma.friendChallenge.update({
      where: { id: challengeId },
      data: { status: 'DECLINED' },
    });
  }

  async submitResult(userId: string, challengeId: string, wpm: number, accuracy: number) {
    const challenge = await this.prisma.friendChallenge.findUnique({ where: { id: challengeId } });

    if (!challenge) throw new NotFoundException('Challenge not found');
    if (challenge.status !== 'ACCEPTED') throw new BadRequestException('Challenge must be accepted first');
    if (challenge.fromUserId !== userId && challenge.toUserId !== userId) {
      throw new ForbiddenException('Not your challenge');
    }

    const isFromUser = challenge.fromUserId === userId;
    const fieldPrefix = isFromUser ? 'fromUser' : 'toUser';

    const alreadySubmitted = isFromUser
      ? challenge.fromUserWpm !== null
      : challenge.toUserWpm !== null;

    if (alreadySubmitted) {
      throw new BadRequestException('You have already submitted your result');
    }

    const updateData: any = {};
    if (isFromUser) {
      updateData.fromUserWpm = wpm;
      updateData.fromUserAccuracy = accuracy;
    } else {
      updateData.toUserWpm = wpm;
      updateData.toUserAccuracy = accuracy;
    }

    const updated = await this.prisma.friendChallenge.update({
      where: { id: challengeId },
      data: updateData,
    });

    const bothSubmitted = updated.fromUserWpm !== null && updated.toUserWpm !== null;

    if (bothSubmitted) {
      let winnerId: string | null = null;

      if (challenge.type === 'WPM_RACE') {
        if (updated.fromUserWpm! > updated.toUserWpm!) {
          winnerId = updated.fromUserId;
        } else if (updated.toUserWpm! > updated.fromUserWpm!) {
          winnerId = updated.toUserId;
        }
      } else if (challenge.type === 'ACCURACY_BATTLE') {
        if (updated.fromUserAccuracy! > updated.toUserAccuracy!) {
          winnerId = updated.fromUserId;
        } else if (updated.toUserAccuracy! > updated.fromUserAccuracy!) {
          winnerId = updated.toUserId;
        }
      } else if (challenge.type === 'BOSS_RUSH') {
        if (updated.fromUserWpm! > updated.toUserWpm!) {
          winnerId = updated.fromUserId;
        } else if (updated.toUserWpm! > updated.fromUserWpm!) {
          winnerId = updated.toUserId;
        }
      }

      await this.prisma.friendChallenge.update({
        where: { id: challengeId },
        data: { status: 'COMPLETED', winnerId },
      });
    }

    return this.prisma.friendChallenge.findUnique({
      where: { id: challengeId },
      include: {
        fromUser: { select: { id: true, username: true, displayName: true, avatarUrl: true, level: true } },
        toUser: { select: { id: true, username: true, displayName: true, avatarUrl: true, level: true } },
      },
    });
  }

  async getMyChallenges(userId: string) {
    const challenges = await this.prisma.friendChallenge.findMany({
      where: {
        OR: [{ fromUserId: userId }, { toUserId: userId }],
      },
      orderBy: { createdAt: 'desc' },
      include: {
        fromUser: { select: { id: true, username: true, displayName: true, avatarUrl: true, level: true } },
        toUser: { select: { id: true, username: true, displayName: true, avatarUrl: true, level: true } },
      },
    });

    const incoming = challenges.filter(
      (c: any) => c.toUserId === userId && c.status === 'PENDING',
    );
    const outgoing = challenges.filter(
      (c: any) => c.fromUserId === userId && c.status === 'PENDING',
    );
    const active = challenges.filter((c: any) => c.status === 'ACCEPTED');
    const past = challenges.filter(
      (c: any) => ['COMPLETED', 'DECLINED', 'CANCELLED'].includes(c.status),
    );

    return { incoming, outgoing, active, past };
  }

  async getChallengeLeaderboard() {
    const challenges = await this.prisma.friendChallenge.findMany({
      where: { status: 'COMPLETED', winnerId: { not: null } },
      orderBy: { updatedAt: 'desc' },
      take: 50,
      include: {
        fromUser: { select: { id: true, username: true, displayName: true, avatarUrl: true, level: true } },
        toUser: { select: { id: true, username: true, displayName: true, avatarUrl: true, level: true } },
      },
    });

    const statsMap = new Map<string, { wins: number; losses: number; total: number }>();

    for (const c of challenges) {
      const winnerId = c.winnerId!;
      const loserId = winnerId === c.fromUserId ? c.toUserId : c.fromUserId;

      if (!statsMap.has(winnerId)) {
        const user = winnerId === c.fromUserId ? c.fromUser : c.toUser;
        statsMap.set(winnerId, { wins: 0, losses: 0, total: 0 });
      }
      if (!statsMap.has(loserId)) {
        const user = loserId === c.fromUserId ? c.fromUser : c.toUser;
        statsMap.set(loserId, { wins: 0, losses: 0, total: 0 });
      }

      statsMap.get(winnerId)!.wins++;
      statsMap.get(winnerId)!.total++;
      statsMap.get(loserId)!.losses++;
      statsMap.get(loserId)!.total++;
    }

    const leaderboard = Array.from(statsMap.entries())
      .map(([userId, stats]) => ({
        userId,
        ...stats,
        winRate: stats.total > 0 ? (stats.wins / stats.total) * 100 : 0,
      }))
      .sort((a, b) => b.wins - a.wins);

    return leaderboard;
  }
}
