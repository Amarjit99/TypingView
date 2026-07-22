import { Controller, Get, Post, Put, Param, Body, UseGuards, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { GuildService } from '../services/guild.service';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';

@ApiTags('Guilds')
@Controller('game/guilds')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class GuildController {
  constructor(private readonly guildService: GuildService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new guild' })
  createGuild(
    @CurrentUser('id') userId: string,
    @Body() data: { name: string; tag: string; description: string; isOpen?: boolean; minWpm?: number; minAccuracy?: number },
  ) {
    return this.guildService.createGuild(userId, data.name, data.tag, data.description, data.isOpen, data.minWpm, data.minAccuracy);
  }

  @Get('mine')
  @ApiOperation({ summary: 'Get my guild' })
  getMyGuild(@CurrentUser('id') userId: string) {
    return this.guildService.getMyGuild(userId);
  }

  @Get('search')
  @ApiOperation({ summary: 'Search guilds' })
  @ApiQuery({ name: 'q', required: true, type: String })
  searchGuilds(@Query('q') query: string) {
    return this.guildService.searchGuilds(query);
  }

  @Get('leaderboard')
  @ApiOperation({ summary: 'Get guild leaderboard' })
  getLeaderboard() {
    return this.guildService.getLeaderboard();
  }

  @Get('invitations')
  @ApiOperation({ summary: 'Get my pending invitations' })
  getInvitations(@CurrentUser('id') userId: string) {
    return this.guildService.getInvitations(userId);
  }

  @Post('invitations/:id/respond')
  @ApiOperation({ summary: 'Respond to a guild invitation' })
  respondToInvitation(
    @CurrentUser('id') userId: string,
    @Param('id') invitationId: string,
    @Body() data: { accept: boolean },
  ) {
    return this.guildService.respondToInvitation(userId, invitationId, data.accept);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get guild details' })
  getGuild(@Param('id') guildId: string) {
    return this.guildService.getGuild(guildId);
  }

  @Post(':id/join')
  @ApiOperation({ summary: 'Join a guild' })
  joinGuild(@CurrentUser('id') userId: string, @Param('id') guildId: string) {
    return this.guildService.joinGuild(userId, guildId);
  }

  @Post(':id/leave')
  @ApiOperation({ summary: 'Leave a guild' })
  leaveGuild(@CurrentUser('id') userId: string, @Param('id') guildId: string) {
    return this.guildService.leaveGuild(userId, guildId);
  }

  @Put(':id/members/:userId/role')
  @ApiOperation({ summary: 'Update member role' })
  updateMemberRole(
    @CurrentUser('id') userId: string,
    @Param('id') guildId: string,
    @Param('userId') targetUserId: string,
    @Body() data: { role: string },
  ) {
    return this.guildService.updateMemberRole(userId, guildId, targetUserId, data.role);
  }

  @Post(':id/invite')
  @ApiOperation({ summary: 'Invite a player to guild' })
  invitePlayer(
    @CurrentUser('id') userId: string,
    @Param('id') guildId: string,
    @Body() data: { userId: string; message?: string },
  ) {
    return this.guildService.invitePlayer(guildId, userId, data.userId, data.message);
  }

  @Post(':id/battle')
  @ApiOperation({ summary: 'Create a guild battle' })
  createGuildBattle(
    @CurrentUser('id') userId: string,
    @Param('id') guildId: string,
    @Body() data: { opponentGuildId: string; type: string },
  ) {
    return this.guildService.createGuildBattle(userId, guildId, data.opponentGuildId, data.type);
  }
}
