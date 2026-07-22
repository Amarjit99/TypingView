import { Controller, Get, Post, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { AchievementsService } from './achievements.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';

@ApiTags('Achievements')
@Controller('achievements')
export class AchievementsController {
  constructor(private readonly achievementsService: AchievementsService) {}

  @Get()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List all achievements with user progress' })
  getProgress(@CurrentUser('id') userId: string) {
    return this.achievementsService.getProgress(userId);
  }

  @Get('all')
  @Public()
  @ApiOperation({ summary: 'List all achievements (public)' })
  findAll() {
    return this.achievementsService.findAll();
  }

  @Get('stats')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get achievement stats' })
  getStats(@CurrentUser('id') userId: string) {
    return this.achievementsService.getStats(userId);
  }

  @Get('recent')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get recently unlocked achievements' })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  getRecent(
    @CurrentUser('id') userId: string,
    @Query('limit') limit?: string,
  ) {
    return this.achievementsService.getRecentUnlocks(userId, limit ? +limit : 10);
  }

  @Get('my')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get user achievements with progress' })
  getUserAchievements(@CurrentUser('id') userId: string) {
    return this.achievementsService.getUserAchievements(userId);
  }

  @Get('badges')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get user badges' })
  getUserBadges(@CurrentUser('id') userId: string) {
    return this.achievementsService.getUserBadges(userId);
  }

  @Get('level-progress')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get user level progression' })
  getLevelProgress(@CurrentUser('id') userId: string) {
    return this.achievementsService.getLevelProgress(userId);
  }

  @Get('xp-history')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get XP transaction history' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  getXpHistory(
    @CurrentUser('id') userId: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.achievementsService.getXpHistory(userId, page ? +page : 1, limit ? +limit : 20);
  }

  @Get('coin-history')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get coin transaction history' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  getCoinHistory(
    @CurrentUser('id') userId: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.achievementsService.getCoinHistory(userId, page ? +page : 1, limit ? +limit : 20);
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get single achievement detail' })
  getById(@CurrentUser('id') userId: string, @Param('id') id: string) {
    return this.achievementsService.getUserAchievementDetail(userId, id);
  }

  @Post(':id/claim')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Claim achievement reward' })
  claim(@CurrentUser('id') userId: string, @Param('id') id: string) {
    return this.achievementsService.claimReward(userId, id);
  }
}
