import { Controller, Get, Post, Param, Body, UseGuards, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { MiniGameService } from '../services/mini-game.service';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';

@ApiTags('Mini-games')
@Controller('game/mini-games')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class MiniGameController {
  constructor(private readonly miniGameService: MiniGameService) {}

  @Get()
  @ApiOperation({ summary: 'List all mini-games' })
  getMiniGames() {
    return this.miniGameService.getMiniGames();
  }

  @Get('my-scores')
  @ApiOperation({ summary: 'Get user high scores' })
  getMyScores(@CurrentUser('id') userId: string) {
    return this.miniGameService.getMyHighScores(userId);
  }

  @Post(':id/start')
  @ApiOperation({ summary: 'Start a mini-game session' })
  startGame(@CurrentUser('id') userId: string, @Param('id') gameId: string) {
    return this.miniGameService.startGame(userId, gameId);
  }

  @Post(':id/submit')
  @ApiOperation({ summary: 'Submit mini-game score' })
  submitScore(
    @CurrentUser('id') userId: string,
    @Param('id') gameId: string,
    @Body() data: { score: number; wpm?: number; accuracy?: number },
  ) {
    return this.miniGameService.submitScore(userId, gameId, data);
  }

  @Get(':id/leaderboard')
  @ApiOperation({ summary: 'Get mini-game leaderboard' })
  getLeaderboard(@Param('id') id: string, @Query('limit') limit?: string) {
    return this.miniGameService.getLeaderboard(id, limit ? parseInt(limit, 10) : 50);
  }
}
