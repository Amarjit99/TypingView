import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { MultiplayerService } from './multiplayer.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { MatchType, MatchStatus, TournamentStatus } from '@typingmaster/types';

@ApiTags('Multiplayer')
@Controller('multiplayer')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class MultiplayerController {
  constructor(private readonly multiplayerService: MultiplayerService) {}

  @Post('matches')
  @ApiOperation({ summary: 'Create a new match' })
  async createMatch(
    @CurrentUser('id') userId: string,
    @Body() input: { type: MatchType; maxPlayers?: number; duration?: number; minWpm?: number; maxWpm?: number; title?: string },
  ) {
    return this.multiplayerService.createMatch(userId, input);
  }

  @Get('matches')
  @ApiOperation({ summary: 'List available matches' })
  @ApiQuery({ name: 'type', enum: MatchType, required: false })
  @ApiQuery({ name: 'status', enum: MatchStatus, required: false })
  @ApiQuery({ name: 'page', type: Number, required: false })
  @ApiQuery({ name: 'limit', type: Number, required: false })
  async listMatches(
    @Query('type') type?: MatchType,
    @Query('status') status?: MatchStatus,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.multiplayerService.listMatches({ type, status, page, limit });
  }

  @Get('matches/:id')
  @ApiOperation({ summary: 'Get match details' })
  async getMatch(@Param('id') id: string) {
    return this.multiplayerService.getMatch(id);
  }

  @Post('matches/:id/join')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Join a match' })
  @ApiQuery({ name: 'roomCode', type: String, required: false })
  async joinMatch(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
    @Query('roomCode') roomCode?: string,
  ) {
    return this.multiplayerService.joinMatch(userId, id, roomCode);
  }

  @Post('matches/:id/leave')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Leave a match' })
  async leaveMatch(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
  ) {
    return this.multiplayerService.leaveMatch(userId, id);
  }

  @Post('matches/:id/start')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Start a match (host only)' })
  async startMatch(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
  ) {
    return this.multiplayerService.startMatch(userId, id);
  }

  @Post('matches/:id/result')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Submit match result' })
  async submitResult(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
    @Body() result: { wpm: number; accuracy: number; progress: number; errors: number },
  ) {
    return this.multiplayerService.submitResult(userId, id, result);
  }

  @Get('leaderboard')
  @ApiOperation({ summary: 'Get leaderboard' })
  @ApiQuery({ name: 'type', enum: ['global', 'weekly', 'monthly', 'friends'], required: false })
  @ApiQuery({ name: 'page', type: Number, required: false })
  @ApiQuery({ name: 'limit', type: Number, required: false })
  async getLeaderboard(
    @CurrentUser('id') userId: string,
    @Query('type') type: 'global' | 'weekly' | 'monthly' | 'friends' = 'global',
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.multiplayerService.getLeaderboard({ type, userId, page, limit });
  }

  @Post('tournaments')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a tournament' })
  async createTournament(
    @CurrentUser('id') userId: string,
    @Body()
    input: {
      name: string;
      description: string;
      maxPlayers: number;
      minWpm?: number;
      startDate: string;
      endDate: string;
      registrationEndDate: string;
      prize: { xp: number; coins: number; badgeId?: string; titleId?: string; cashPrize?: number };
      rules?: { key: string; value: string; description: string }[];
    },
  ) {
    return this.multiplayerService.createTournament(userId, input);
  }

  @Get('tournaments')
  @ApiOperation({ summary: 'List tournaments' })
  @ApiQuery({ name: 'status', enum: TournamentStatus, required: false })
  @ApiQuery({ name: 'page', type: Number, required: false })
  @ApiQuery({ name: 'limit', type: Number, required: false })
  async listTournaments(
    @Query('status') status?: TournamentStatus,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.multiplayerService.listTournaments({ status, page, limit });
  }

  @Get('tournaments/:id')
  @ApiOperation({ summary: 'Get tournament details' })
  async getTournament(@Param('id') id: string) {
    return this.multiplayerService.getTournament(id);
  }

  @Post('tournaments/:id/join')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Join a tournament' })
  async joinTournament(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
  ) {
    return this.multiplayerService.joinTournament(userId, id);
  }

  @Get('tournaments/:id/bracket')
  @ApiOperation({ summary: 'Get tournament bracket' })
  async getTournamentBracket(@Param('id') id: string) {
    return this.multiplayerService.getTournamentBracket(id);
  }
}
