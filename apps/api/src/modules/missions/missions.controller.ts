import { Controller, Get, Post, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { MissionsService } from './missions.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';

@ApiTags('Missions')
@Controller()
export class MissionsController {
  constructor(private readonly missionsService: MissionsService) {}

  @Get('missions')
  @Public()
  @ApiOperation({ summary: 'List all missions' })
  findAll() {
    return this.missionsService.findAll();
  }

  @Get('missions/my')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get user mission progress' })
  getUserMissions(@CurrentUser('id') userId: string) {
    return this.missionsService.getUserMissions(userId);
  }

  @Post('missions/:id/complete')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Complete a mission objective' })
  completeObjective(
    @CurrentUser('id') userId: string,
    @Param('id') missionId: string,
  ) {
    return this.missionsService.completeObjective(userId, missionId, 0);
  }

  @Get('quests/daily')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get daily quests' })
  getDailyQuests(@CurrentUser('id') userId: string) {
    return this.missionsService.getUserQuests(userId, true);
  }

  @Get('quests/weekly')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get weekly quests' })
  getWeeklyQuests(@CurrentUser('id') userId: string) {
    return this.missionsService.getUserQuests(userId, false, true);
  }

  @Post('quests/:id/claim')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Claim quest rewards' })
  claimQuestReward(
    @CurrentUser('id') userId: string,
    @Param('id') questId: string,
  ) {
    return this.missionsService.claimQuestReward(userId, questId);
  }
}
