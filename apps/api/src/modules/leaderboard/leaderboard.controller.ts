import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { LeaderboardService } from './leaderboard.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';

@ApiTags('Leaderboard')
@Controller('leaderboard')
export class LeaderboardController {
  constructor(private readonly leaderboardService: LeaderboardService) {}

  @Get('global')
  @Public()
  @ApiOperation({ summary: 'Get global leaderboard with filters' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'period', required: false, enum: ['all-time', 'monthly', 'weekly'] })
  @ApiQuery({ name: 'class', required: false, description: 'Character class filter' })
  @ApiQuery({ name: 'gameType', required: false, description: 'Game type filter' })
  getGlobal(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('period') period?: string,
    @Query('class') classFilter?: string,
    @Query('gameType') gameType?: string,
  ) {
    return this.leaderboardService.getGlobal(page ? +page : 1, limit ? +limit : 50, period, classFilter, gameType);
  }

  @Get('global/:type')
  @Public()
  @ApiOperation({ summary: 'Get type-specific leaderboard (wpm, accuracy, xp, gold, streak, wins)' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'period', required: false, enum: ['all-time', 'monthly', 'weekly'] })
  getByType(
    @Param('type') type: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('period') period?: string,
  ) {
    return this.leaderboardService.getByType(type, page ? +page : 1, limit ? +limit : 50, period);
  }

  @Get('weekly')
  @Public()
  @ApiOperation({ summary: 'Get weekly leaderboard' })
  getWeekly() {
    return this.leaderboardService.getWeekly(1, 50);
  }

  @Get('monthly')
  @Public()
  @ApiOperation({ summary: 'Get monthly leaderboard' })
  getMonthly() {
    return this.leaderboardService.getMonthly(1, 50);
  }

  @Get('rank/:userId')
  @Public()
  @ApiOperation({ summary: 'Get a user rank across all categories' })
  getUserRank(@Param('userId') userId: string) {
    return this.leaderboardService.getUserRank(userId);
  }

  @Get('friends/:userId')
  @Public()
  @ApiOperation({ summary: 'Get friends leaderboard' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'sortBy', required: false })
  getFriends(
    @Param('userId') userId: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('sortBy') sortBy?: string,
  ) {
    return this.leaderboardService.getFriends(userId, page ? +page : 1, limit ? +limit : 50, sortBy);
  }

  @Get('class/:class')
  @Public()
  @ApiOperation({ summary: 'Get leaderboard filtered by character class' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'sortBy', required: false })
  getByClass(
    @Param('class') characterClass: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('sortBy') sortBy?: string,
  ) {
    return this.leaderboardService.getByClass(characterClass, page ? +page : 1, limit ? +limit : 50, sortBy);
  }

  @Get('history/:userId')
  @Public()
  @ApiOperation({ summary: 'Get user rank history over time' })
  getHistory(@Param('userId') userId: string) {
    return this.leaderboardService.getHistory(userId);
  }

  @Get('rank')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current user rank' })
  getMyRank(@CurrentUser('id') userId: string) {
    return this.leaderboardService.getUserRank(userId);
  }

  @Get('friends')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get friends leaderboard (authenticated)' })
  getMyFriends(@CurrentUser('id') userId: string) {
    return this.leaderboardService.getFriends(userId, 1, 50);
  }
}
