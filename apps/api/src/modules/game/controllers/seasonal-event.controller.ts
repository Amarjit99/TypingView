import { Controller, Get, Post, Param, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { SeasonalEventService } from '../services/seasonal-event.service';

@ApiTags('Seasonal Events')
@Controller('events')
export class SeasonalEventController {
  constructor(private readonly seasonalEventService: SeasonalEventService) {}

  @Get('active')
  @ApiOperation({ summary: 'Get active seasonal events' })
  getActiveEvents() {
    return this.seasonalEventService.getActiveEvents();
  }

  @Get('upcoming')
  @ApiOperation({ summary: 'Get upcoming seasonal events' })
  getUpcomingEvents() {
    return this.seasonalEventService.getUpcomingEvents();
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get event details with leaderboard' })
  getEventDetails(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.seasonalEventService.getEventDetails(id, userId);
  }

  @Post(':id/join')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Join a seasonal event' })
  joinEvent(@CurrentUser('id') userId: string, @Param('id') id: string) {
    return this.seasonalEventService.joinEvent(userId, id);
  }

  @Post(':id/score')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Submit score for an event' })
  submitScore(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
    @Body('wpm') wpm: number,
    @Body('accuracy') accuracy: number,
  ) {
    return this.seasonalEventService.submitScore(userId, id, wpm, accuracy);
  }

  @Get(':id/rewards')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get event rewards for current user' })
  getEventRewards(@CurrentUser('id') userId: string, @Param('id') id: string) {
    return this.seasonalEventService.getEventRewards(userId, id);
  }
}
