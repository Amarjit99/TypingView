import { Controller, Get, Post, Param, Body, UseGuards, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { TournamentService } from '../services/tournament.service';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';

@ApiTags('Tournaments')
@Controller('game/tournaments')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class TournamentController {
  constructor(private readonly tournamentService: TournamentService) {}

  @Get()
  @ApiOperation({ summary: 'Get active tournaments' })
  getActiveTournaments() {
    return this.tournamentService.getActiveTournaments();
  }

  @Get('my')
  @ApiOperation({ summary: 'Get my tournaments' })
  getMyTournaments(@CurrentUser('id') userId: string) {
    return this.tournamentService.getMyTournaments(userId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get tournament details with bracket' })
  getTournamentDetails(@Param('id') tournamentId: string) {
    return this.tournamentService.getTournamentDetails(tournamentId);
  }

  @Post()
  @ApiOperation({ summary: 'Create a new tournament' })
  createTournament(
    @CurrentUser('id') userId: string,
    @Body() data: {
      name: string;
      description: string;
      type?: string;
      maxPlayers?: number;
      minPlayers?: number;
      entryFee?: number;
      prizeDistribution?: any[];
      rules?: any;
      startDate: string;
      registrationEnd: string;
    },
  ) {
    return this.tournamentService.createTournament(userId, data);
  }

  @Post(':id/join')
  @ApiOperation({ summary: 'Join a tournament' })
  joinTournament(@CurrentUser('id') userId: string, @Param('id') tournamentId: string) {
    return this.tournamentService.joinTournament(userId, tournamentId);
  }

  @Post(':id/leave')
  @ApiOperation({ summary: 'Leave a tournament' })
  leaveTournament(@CurrentUser('id') userId: string, @Param('id') tournamentId: string) {
    return this.tournamentService.leaveTournament(userId, tournamentId);
  }

  @Post(':id/start')
  @ApiOperation({ summary: 'Start a tournament (creator only)' })
  startTournament(@CurrentUser('id') userId: string, @Param('id') tournamentId: string) {
    return this.tournamentService.startTournament(userId, tournamentId);
  }

  @Post('matches/:id/result')
  @ApiOperation({ summary: 'Submit match result (creator only)' })
  submitMatchResult(
    @CurrentUser('id') userId: string,
    @Param('id') matchId: string,
    @Body() data: { winnerId: string; player1Wpm: number; player2Wpm: number; player1Acc: number; player2Acc: number },
  ) {
    return this.tournamentService.submitMatchResult(
      userId,
      matchId,
      data.winnerId,
      data.player1Wpm,
      data.player2Wpm,
      data.player1Acc,
      data.player2Acc,
    );
  }
}
