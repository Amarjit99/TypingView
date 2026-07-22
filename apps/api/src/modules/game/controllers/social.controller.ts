import { Controller, Get, Post, Param, Body, UseGuards, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { FriendChallengeService } from '../services/friend-challenge.service';
import { GiftService } from '../services/gift.service';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { Inject } from '@nestjs/common';
import { PRISMA_CLIENT } from '../../../common/modules/prisma.module';
import { PrismaClient } from '@typingmaster/database';

@ApiTags('Social')
@Controller('social')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class SocialController {
  constructor(
    private readonly friendChallengeService: FriendChallengeService,
    private readonly giftService: GiftService,
    @Inject(PRISMA_CLIENT) private prisma: PrismaClient,
  ) {}

  @Post('challenges')
  @ApiOperation({ summary: 'Create a friend challenge' })
  createChallenge(
    @CurrentUser('id') userId: string,
    @Body() data: { toUserId: string; type: string; wager?: number },
  ) {
    return this.friendChallengeService.createChallenge(userId, data.toUserId, data.type, data.wager ?? 0);
  }

  @Post('challenges/:id/accept')
  @ApiOperation({ summary: 'Accept a pending challenge' })
  acceptChallenge(@CurrentUser('id') userId: string, @Param('id') challengeId: string) {
    return this.friendChallengeService.acceptChallenge(userId, challengeId);
  }

  @Post('challenges/:id/decline')
  @ApiOperation({ summary: 'Decline a pending challenge' })
  declineChallenge(@CurrentUser('id') userId: string, @Param('id') challengeId: string) {
    return this.friendChallengeService.declineChallenge(userId, challengeId);
  }

  @Post('challenges/:id/submit')
  @ApiOperation({ summary: 'Submit challenge result' })
  submitResult(
    @CurrentUser('id') userId: string,
    @Param('id') challengeId: string,
    @Body() data: { wpm: number; accuracy: number },
  ) {
    return this.friendChallengeService.submitResult(userId, challengeId, data.wpm, data.accuracy);
  }

  @Get('challenges')
  @ApiOperation({ summary: 'Get my challenges' })
  getMyChallenges(@CurrentUser('id') userId: string) {
    return this.friendChallengeService.getMyChallenges(userId);
  }

  @Get('challenges/leaderboard')
  @ApiOperation({ summary: 'Get all-time challenge leaderboard' })
  getChallengeLeaderboard() {
    return this.friendChallengeService.getChallengeLeaderboard();
  }

  @Post('gifts')
  @ApiOperation({ summary: 'Send a gift to a friend' })
  sendGift(
    @CurrentUser('id') userId: string,
    @Body() data: { toUserId: string; type: string; refId?: string; quantity?: number; message?: string },
  ) {
    return this.giftService.sendGift(userId, data.toUserId, data.type, data.refId, data.quantity, data.message);
  }

  @Get('gifts')
  @ApiOperation({ summary: 'Get gift history' })
  getGiftHistory(@CurrentUser('id') userId: string) {
    return this.giftService.getGiftHistory(userId);
  }

  @Post('gifts/:id/decline')
  @ApiOperation({ summary: 'Decline a received gift' })
  declineGift(
    @CurrentUser('id') userId: string,
    @Param('id') giftId: string,
    @Body() data: { reason?: string },
  ) {
    return this.giftService.declineGift(userId, giftId, data.reason);
  }

  @Get('compare/:userId')
  @ApiOperation({ summary: 'Compare stats with another user' })
  async compareStats(@CurrentUser('id') currentUserId: string, @Param('userId') otherUserId: string) {
    const [me, them] = await Promise.all([
      this.prisma.user.findUnique({
        where: { id: currentUserId },
        select: {
          id: true, username: true, displayName: true, avatarUrl: true,
          level: true, xp: true, coins: true, averageWpm: true,
          averageAccuracy: true, bestWpm: true, bestAccuracy: true,
          totalLessons: true, totalTimeTyped: true, characterClass: true,
        },
      }),
      this.prisma.user.findUnique({
        where: { id: otherUserId },
        select: {
          id: true, username: true, displayName: true, avatarUrl: true,
          level: true, xp: true, coins: true, averageWpm: true,
          averageAccuracy: true, bestWpm: true, bestAccuracy: true,
          totalLessons: true, totalTimeTyped: true, characterClass: true,
        },
      }),
    ]);

    if (!me || !them) throw new Error('User not found');

    const [myAchievements, theirAchievements] = await Promise.all([
      this.prisma.userAchievement.findMany({
        where: { userId: currentUserId, isCompleted: true },
        include: { achievement: true },
        orderBy: { unlockedAt: 'desc' },
        take: 1,
      }),
      this.prisma.userAchievement.findMany({
        where: { userId: otherUserId, isCompleted: true },
        include: { achievement: true },
        orderBy: { unlockedAt: 'desc' },
        take: 1,
      }),
    ]);

    const comparisons = [
      {
        label: 'Average WPM',
        myValue: me.averageWpm,
        theirValue: them.averageWpm,
        unit: 'wpm',
        higherIsBetter: true,
      },
      {
        label: 'Average Accuracy',
        myValue: me.averageAccuracy,
        theirValue: them.averageAccuracy,
        unit: '%',
        higherIsBetter: true,
      },
      {
        label: 'Level',
        myValue: me.level,
        theirValue: them.level,
        unit: '',
        higherIsBetter: true,
      },
      {
        label: 'Gold',
        myValue: me.coins,
        theirValue: them.coins,
        unit: '',
        higherIsBetter: true,
      },
      {
        label: 'Best WPM',
        myValue: me.bestWpm,
        theirValue: them.bestWpm,
        unit: 'wpm',
        higherIsBetter: true,
      },
      {
        label: 'Lessons Completed',
        myValue: me.totalLessons,
        theirValue: them.totalLessons,
        unit: '',
        higherIsBetter: true,
      },
    ];

    const myBetter: string[] = [];
    const theirBetter: string[] = [];

    for (const c of comparisons) {
      if (c.myValue > c.theirValue) myBetter.push(c.label);
      else if (c.theirValue > c.myValue) theirBetter.push(c.label);
    }

    return {
      me,
      them,
      comparisons,
      insights: {
        myBetter,
        theirBetter,
        tie: myBetter.length === theirBetter.length,
      },
      achievements: {
        myTop: myAchievements[0]?.achievement ?? null,
        theirTop: theirAchievements[0]?.achievement ?? null,
      },
    };
  }
}
