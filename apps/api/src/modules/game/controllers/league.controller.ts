import { Controller, Get, Post, Param, Body, UseGuards, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { LeagueService } from '../services/league.service';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';

@ApiTags('Friend Leagues')
@Controller('game/leagues')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class LeagueController {
  constructor(private readonly leagueService: LeagueService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new league' })
  createLeague(
    @CurrentUser('id') userId: string,
    @Body() data: { name: string; description: string; isPublic?: boolean },
  ) {
    return this.leagueService.createLeague(userId, data.name, data.description, data.isPublic);
  }

  @Post('join')
  @ApiOperation({ summary: 'Join a league by code' })
  joinLeague(@CurrentUser('id') userId: string, @Body() data: { code: string }) {
    return this.leagueService.joinLeague(userId, data.code);
  }

  @Post(':id/leave')
  @ApiOperation({ summary: 'Leave a league' })
  leaveLeague(@CurrentUser('id') userId: string, @Param('id') leagueId: string) {
    return this.leagueService.leaveLeague(userId, leagueId);
  }

  @Get('mine')
  @ApiOperation({ summary: 'Get my leagues' })
  getMyLeagues(@CurrentUser('id') userId: string) {
    return this.leagueService.getMyLeagues(userId);
  }

  @Get('public')
  @ApiOperation({ summary: 'Browse public leagues' })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  getPublicLeagues(@Query('limit') limit?: number) {
    return this.leagueService.getPublicLeagues(limit);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get league details with members' })
  getLeagueDetails(@Param('id') leagueId: string) {
    return this.leagueService.getLeagueDetails(leagueId);
  }

  @Post(':id/stats')
  @ApiOperation({ summary: 'Update member stats in league' })
  updateStats(
    @CurrentUser('id') userId: string,
    @Param('id') leagueId: string,
    @Body() data: { wpm: number; accuracy: number; xp: number },
  ) {
    return this.leagueService.updateMemberStats(userId, leagueId, data.wpm, data.accuracy, data.xp);
  }

  @Get(':id/leaderboard')
  @ApiOperation({ summary: 'Get season leaderboard' })
  @ApiQuery({ name: 'seasonId', required: false, type: String })
  getSeasonLeaderboard(@Param('id') leagueId: string, @Query('seasonId') seasonId?: string) {
    return this.leagueService.getSeasonLeaderboard(leagueId, seasonId);
  }

  @Post(':id/seasons/create')
  @ApiOperation({ summary: 'Create a new season for league' })
  createSeason(@Param('id') leagueId: string) {
    return this.leagueService.createSeason(leagueId);
  }
}
