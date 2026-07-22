import { Controller, Get, Post, Param, Body, UseGuards, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { BossService } from '../services/boss.service';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';

@ApiTags('Boss Battles')
@Controller('game/bosses')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class BossController {
  constructor(private readonly bossService: BossService) {}

  @Get()
  @ApiOperation({ summary: 'List all bosses with user battle status' })
  getBosses(@CurrentUser('id') userId: string) {
    return this.bossService.getBosses(userId);
  }

  @Get('history')
  @ApiOperation({ summary: 'Get user battle history' })
  getHistory(@CurrentUser('id') userId: string) {
    return this.bossService.getBattleHistory(userId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get boss details with current battle' })
  getBossDetail(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.bossService.getBossDetail(id, userId);
  }

  @Post(':id/start')
  @ApiOperation({ summary: 'Start a boss battle' })
  startBattle(@CurrentUser('id') userId: string, @Param('id') bossId: string) {
    return this.bossService.startBattle(userId, bossId);
  }

  @Post(':id/submit')
  @ApiOperation({ summary: 'Submit battle result' })
  submitBattle(
    @CurrentUser('id') userId: string,
    @Param('id') bossId: string,
    @Body() data: { battleId: string; wpm: number; accuracy: number; damage: number; duration?: number },
  ) {
    return this.bossService.submitBattleResult(userId, data.battleId, data);
  }

  @Get(':id/leaderboard')
  @ApiOperation({ summary: 'Get leaderboard for a boss' })
  getLeaderboard(@Param('id') id: string) {
    return this.bossService.getLeaderboard(id);
  }
}
