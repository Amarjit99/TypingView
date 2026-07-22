import {
  Controller, Get, Post, Put, Delete, Param, Query, Body, UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { EventsService } from './events.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@ApiTags('Events')
@Controller('events')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  @Get()
  @ApiOperation({ summary: 'List events with optional filters' })
  @ApiQuery({ name: 'type', required: false })
  @ApiQuery({ name: 'status', required: false })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'limit', required: false })
  list(
    @Query('type') type?: string,
    @Query('status') status?: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.eventsService.list({ type, status, page, limit });
  }

  @Get('active')
  @ApiOperation({ summary: 'Get currently active events' })
  getActive() {
    return this.eventsService.getActive();
  }

  @Get('upcoming')
  @ApiOperation({ summary: 'Get upcoming events' })
  getUpcoming() {
    return this.eventsService.getUpcoming();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get event details with leaderboard' })
  getById(@Param('id') id: string) {
    return this.eventsService.getById(id);
  }

  @Get(':id/details')
  @ApiOperation({ summary: 'Get event details with user status' })
  getDetails(@CurrentUser('id') userId: string, @Param('id') id: string) {
    return this.eventsService.getEventDetails(id, userId);
  }

  @Get(':id/rewards')
  @ApiOperation({ summary: 'Get my reward tier for event' })
  getRewards(@CurrentUser('id') userId: string, @Param('id') id: string) {
    return this.eventsService.getEventRewards(userId, id);
  }

  @Post(':id/join')
  @ApiOperation({ summary: 'Join an event' })
  join(@CurrentUser('id') userId: string, @Param('id') id: string) {
    return this.eventsService.join(userId, id);
  }

  @Post(':id/leave')
  @ApiOperation({ summary: 'Leave an event' })
  leave(@CurrentUser('id') userId: string, @Param('id') id: string) {
    return this.eventsService.leave(userId, id);
  }

  @Post(':id/submit-score')
  @ApiOperation({ summary: 'Submit score for an event' })
  submitScore(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
    @Body() score: { wpm: number; accuracy: number },
  ) {
    return this.eventsService.submitScore(userId, id, score);
  }

  @Post()
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'SUPER_ADMIN')
  @ApiOperation({ summary: 'Create an event (admin)' })
  create(@CurrentUser('id') userId: string, @Body() data: any) {
    return this.eventsService.create({ ...data, createdBy: userId });
  }

  @Put(':id')
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'SUPER_ADMIN')
  @ApiOperation({ summary: 'Update an event (admin)' })
  update(@Param('id') id: string, @Body() data: any) {
    return this.eventsService.update(id, data);
  }

  @Delete(':id')
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'SUPER_ADMIN')
  @ApiOperation({ summary: 'Delete an event (admin)' })
  remove(@Param('id') id: string) {
    return this.eventsService.remove(id);
  }
}
