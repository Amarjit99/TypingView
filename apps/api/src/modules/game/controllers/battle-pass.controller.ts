import { Controller, Get, Post, Param, Body, UseGuards, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { BattlePassService } from '../services/battle-pass.service';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';

@ApiTags('Battle Pass')
@Controller('game/battle-pass')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class BattlePassController {
  constructor(private readonly battlePassService: BattlePassService) {}

  @Get('season')
  @ApiOperation({ summary: 'Get current active battle pass season' })
  getCurrentSeason() {
    return this.battlePassService.getCurrentSeason();
  }

  @Get('my-progress')
  @ApiOperation({ summary: 'Get my battle pass progress' })
  getMyProgress(@CurrentUser('id') userId: string) {
    return this.battlePassService.getMyProgress(userId);
  }

  @Post('claim/:tier')
  @ApiOperation({ summary: 'Claim a tier reward' })
  claimReward(@CurrentUser('id') userId: string, @Param('tier') tier: string) {
    return this.battlePassService.claimReward(userId, parseInt(tier, 10));
  }

  @Post('purchase-premium')
  @ApiOperation({ summary: 'Purchase premium battle pass' })
  purchasePremium(@CurrentUser('id') userId: string) {
    return this.battlePassService.purchasePremium(userId);
  }

  @Get('leaderboard')
  @ApiOperation({ summary: 'Get battle pass leaderboard' })
  @ApiQuery({ name: 'seasonId', required: false })
  @ApiQuery({ name: 'limit', required: false })
  getLeaderboard(
    @Query('seasonId') seasonId?: string,
    @Query('limit') limit?: string,
  ) {
    return this.battlePassService.getLeaderboard(
      seasonId,
      limit ? parseInt(limit, 10) : 50,
    );
  }

  @Post('add-xp')
  @ApiOperation({ summary: 'Add XP to battle pass (testing)' })
  addXp(@CurrentUser('id') userId: string, @Body() body: { amount: number }) {
    return this.battlePassService.addXp(userId, body.amount);
  }
}
