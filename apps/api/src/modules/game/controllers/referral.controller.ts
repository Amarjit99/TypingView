import { Controller, Get, Post, Param, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { ReferralService } from '../services/referral.service';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';

@ApiTags('Referral')
@Controller('game/referral')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class ReferralController {
  constructor(private readonly referralService: ReferralService) {}

  @Get('code')
  @ApiOperation({ summary: 'Get my referral code' })
  getMyCode(@CurrentUser('id') userId: string) {
    return this.referralService.getMyReferralCode(userId);
  }

  @Get('stats')
  @ApiOperation({ summary: 'Get my referral stats' })
  getStats(@CurrentUser('id') userId: string) {
    return this.referralService.getReferralStats(userId);
  }

  @Post('claim/:rewardId')
  @ApiOperation({ summary: 'Claim a referral reward' })
  claimReward(@CurrentUser('id') userId: string, @Param('rewardId') rewardId: string) {
    return this.referralService.claimReferralReward(userId, rewardId);
  }

  @Post('process')
  @ApiOperation({ summary: 'Process a referral code (called on registration)' })
  processReferral(@Body('code') code: string, @CurrentUser('id') userId: string) {
    return this.referralService.processReferral(code, userId);
  }
}
