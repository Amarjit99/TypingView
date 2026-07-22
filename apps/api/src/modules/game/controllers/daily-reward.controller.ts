import { Controller, Get, Post, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { DailyRewardService } from '../services/daily-reward.service';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';

@ApiTags('Daily Rewards')
@Controller('game/daily-rewards')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class DailyRewardController {
  constructor(private readonly dailyRewardService: DailyRewardService) {}

  @Get('calendar')
  @ApiOperation({ summary: 'Get monthly daily rewards calendar' })
  getCalendar(@CurrentUser('id') userId: string) {
    return this.dailyRewardService.getCalendar(userId);
  }

  @Post('claim/:day')
  @ApiOperation({ summary: 'Claim a specific day reward' })
  claimReward(@CurrentUser('id') userId: string, @Param('day') day: string) {
    return this.dailyRewardService.claimReward(userId, parseInt(day, 10));
  }

  @Post('claim-all')
  @ApiOperation({ summary: 'Claim all available rewards' })
  claimAll(@CurrentUser('id') userId: string) {
    return this.dailyRewardService.claimAllAvailable(userId);
  }
}
