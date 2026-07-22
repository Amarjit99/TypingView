import { Controller, Get, Post, Param, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { DailyChallengeService } from '../services/daily-challenge.service';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';

@ApiTags('Daily Challenges')
@Controller('game/daily-challenges')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class DailyChallengeController {
  constructor(private readonly dailyChallengeService: DailyChallengeService) {}

  @Get()
  @ApiOperation({ summary: 'Get today\'s daily challenges with user progress' })
  getToday(@CurrentUser('id') userId: string) {
    return this.dailyChallengeService.getTodayChallenges(userId);
  }

  @Post('update-progress')
  @ApiOperation({ summary: 'Update challenge progress (called by other services)' })
  updateProgress(
    @CurrentUser('id') userId: string,
    @Body() data: { type: string; amount: number },
  ) {
    return this.dailyChallengeService.updateProgress(userId, data.type, data.amount);
  }

  @Post(':id/claim')
  @ApiOperation({ summary: 'Claim challenge reward' })
  claimReward(@CurrentUser('id') userId: string, @Param('id') challengeId: string) {
    return this.dailyChallengeService.claimReward(userId, challengeId);
  }
}