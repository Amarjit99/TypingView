import { Injectable, Inject, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { PRISMA_CLIENT } from '../../../common/modules/prisma.module';
import { PrismaClient } from '@typingmaster/database';

@Injectable()
export class TournamentService {
  private readonly logger = new Logger(TournamentService.name);

  constructor(@Inject(PRISMA_CLIENT) private prisma: PrismaClient) {}

  async getActiveTournaments() {
    return this.prisma.tournament.findMany({
      where: { status: { in: ['REGISTRATION', 'IN_PROGRESS'] } },
      include: { _count: { select: { participants: true } } },
      orderBy: { startDate: 'asc' },
    });
  }

  async getTournamentDetails(tournamentId: string) {
    const tournament = await this.prisma.tournament.findUnique({
      where: { id: tournamentId },
      include: {
        participants: {
          include: { user: { select: { id: true, username: true, avatarUrl: true, characterClass: true } } },
        },
        matches: { orderBy: [{ round: 'asc' }, { matchIndex: 'asc' }] },
      },
    });
    if (!tournament) throw new NotFoundException('Tournament not found');
    return tournament;
  }

  async createTournament(userId: string, data: any) {
    const entryFee = data.entryFee || 0;
    const maxPlayers = data.maxPlayers || 16;

    const tournament = await this.prisma.tournament.create({
      data: {
        name: data.name,
        description: data.description,
        type: data.type || 'SINGLE_ELIMINATION',
        maxPlayers,
        minPlayers: data.minPlayers || 4,
        entryFee,
        prizeDistribution: data.prizeDistribution || [
          { rank: 1, gold: Math.floor(entryFee * maxPlayers * 0.5) },
          { rank: 2, gold: Math.floor(entryFee * maxPlayers * 0.3) },
          { rank: 3, gold: Math.floor(entryFee * maxPlayers * 0.2) },
        ],
        rules: data.rules || {},
        startDate: new Date(data.startDate),
        registrationEnd: new Date(data.registrationEnd),
        createdBy: userId,
      },
    });

    await this.joinTournament(userId, tournament.id, true);
    return this.getTournamentDetails(tournament.id);
  }

  async joinTournament(userId: string, tournamentId: string, isCreator = false) {
    const tournament = await this.prisma.tournament.findUnique({
      where: { id: tournamentId },
      include: { _count: { select: { participants: true } } },
    });

    if (!tournament) throw new NotFoundException('Tournament not found');
    if (tournament.status !== 'REGISTRATION') throw new BadRequestException('Registration is closed');
    if (tournament._count.participants >= tournament.maxPlayers) throw new BadRequestException('Tournament is full');

    const existing = await this.prisma.tournamentParticipant.findUnique({
      where: { tournamentId_userId: { tournamentId, userId } },
    });
    if (existing) throw new BadRequestException('Already registered');

    if (tournament.entryFee > 0 && !isCreator) {
      const user = await this.prisma.user.findUnique({ where: { id: userId } });
      if (!user || user.gold < tournament.entryFee) throw new BadRequestException('Not enough gold');
      await this.prisma.user.update({ where: { id: userId }, data: { gold: { decrement: tournament.entryFee } } });
      await this.prisma.tournament.update({ where: { id: tournamentId }, data: { prizePool: { increment: tournament.entryFee } } });
    }

    const participant = await this.prisma.tournamentParticipant.create({
      data: { tournamentId, userId },
    });

    await this.prisma.tournament.update({
      where: { id: tournamentId },
      data: { registered: { increment: 1 } },
    });

    return participant;
  }

  async leaveTournament(userId: string, tournamentId: string) {
    const participant = await this.prisma.tournamentParticipant.findUnique({
      where: { tournamentId_userId: { tournamentId, userId } },
    });
    if (!participant) throw new NotFoundException('Not a participant');

    await this.prisma.tournamentParticipant.delete({ where: { id: participant.id } });

    await this.prisma.tournament.update({
      where: { id: tournamentId },
      data: { registered: { decrement: 1 } },
    });

    const tournament = await this.prisma.tournament.findUnique({ where: { id: tournamentId } });
    if (tournament.status === 'REGISTRATION' && tournament.entryFee > 0 && tournament.createdBy !== userId) {
      await this.prisma.user.update({ where: { id: userId }, data: { gold: { increment: tournament.entryFee } } });
      await this.prisma.tournament.update({ where: { id: tournamentId }, data: { prizePool: { decrement: tournament.entryFee } } });
    }
  }

  async startTournament(userId: string, tournamentId: string) {
    const tournament = await this.prisma.tournament.findUnique({
      where: { id: tournamentId },
      include: { participants: { orderBy: { joinedAt: 'asc' } } },
    });

    if (!tournament) throw new NotFoundException('Tournament not found');
    if (tournament.createdBy !== userId) throw new BadRequestException('Only the creator can start the tournament');
    if (tournament.status !== 'REGISTRATION') throw new BadRequestException('Tournament already started or completed');

    const playerCount = tournament.participants.length;
    if (playerCount < tournament.minPlayers) throw new BadRequestException(`Need at least ${tournament.minPlayers} players to start`);

    const shuffled = [...tournament.participants].sort(() => Math.random() - 0.5);
    for (let i = 0; i < shuffled.length; i++) {
      await this.prisma.tournamentParticipant.update({
        where: { id: shuffled[i].id },
        data: { seed: i + 1 },
      });
    }

    const bracketSize = this.nextPowerOfTwo(playerCount);
    let matchIndex = 0;
    for (let i = 0; i < bracketSize; i += 2) {
      const p1 = shuffled[i]?.userId || null;
      const p2 = shuffled[i + 1]?.userId || null;

      if (p1 && p2) {
        await this.prisma.tournamentMatch.create({
          data: { tournamentId, round: 1, matchIndex, player1Id: p1, player2Id: p2, status: 'PENDING' },
        });
      } else if (p1 && !p2) {
        await this.prisma.tournamentMatch.create({
          data: { tournamentId, round: 1, matchIndex, player1Id: p1, winnerId: p1, status: 'BYE' },
        });
      } else if (!p1 && p2) {
        await this.prisma.tournamentMatch.create({
          data: { tournamentId, round: 1, matchIndex, player2Id: p2, winnerId: p2, status: 'BYE' },
        });
      }
      matchIndex++;
    }

    await this.prisma.tournament.update({
      where: { id: tournamentId },
      data: { status: 'IN_PROGRESS', registered: playerCount },
    });

    return this.getTournamentDetails(tournamentId);
  }

  async submitMatchResult(userId: string, matchId: string, winnerId: string, p1Wpm: number, p2Wpm: number, p1Acc: number, p2Acc: number) {
    const match = await this.prisma.tournamentMatch.findUnique({
      where: { id: matchId },
      include: { tournament: true },
    });

    if (!match) throw new NotFoundException('Match not found');
    if (match.status !== 'PENDING') throw new BadRequestException('Match already completed');
    if (match.tournament.createdBy !== userId) throw new BadRequestException('Only the tournament creator can submit results');
    if (winnerId !== match.player1Id && winnerId !== match.player2Id) throw new BadRequestException('Invalid winner');

    const loserId = winnerId === match.player1Id ? match.player2Id : match.player1Id;

    await this.prisma.tournamentMatch.update({
      where: { id: matchId },
      data: {
        winnerId,
        player1Wpm: p1Wpm,
        player2Wpm: p2Wpm,
        player1Acc: p1Acc,
        player2Acc: p2Acc,
        status: 'COMPLETED',
        completedAt: new Date(),
      },
    });

    if (loserId) {
      const loserParticipant = await this.prisma.tournamentParticipant.findUnique({
        where: { tournamentId_userId: { tournamentId: match.tournamentId, userId: loserId } },
      });
      if (loserParticipant) {
        await this.prisma.tournamentParticipant.update({
          where: { id: loserParticipant.id },
          data: { eliminatedAt: new Date() },
        });
      }
    }

    const totalRounds = Math.ceil(Math.log2(this.nextPowerOfTwo(match.tournament.registered)));
    const nextRound = match.round + 1;

    if (nextRound <= totalRounds) {
      const nextMatchIndex = Math.floor(match.matchIndex / 2);

      let nextMatch = await this.prisma.tournamentMatch.findFirst({
        where: { tournamentId: match.tournamentId, round: nextRound, matchIndex: nextMatchIndex },
      });

      if (!nextMatch) {
        nextMatch = await this.prisma.tournamentMatch.create({
          data: { tournamentId: match.tournamentId, round: nextRound, matchIndex: nextMatchIndex, status: 'PENDING' },
        });
      }

      if (match.matchIndex % 2 === 0) {
        await this.prisma.tournamentMatch.update({
          where: { id: nextMatch.id },
          data: { player1Id: winnerId },
        });
      } else {
        await this.prisma.tournamentMatch.update({
          where: { id: nextMatch.id },
          data: { player2Id: winnerId },
        });
      }

      if (nextRound === totalRounds) {
        await this.prisma.tournament.update({
          where: { id: match.tournamentId },
          data: { status: 'COMPLETED' },
        });
      }
    }

    return this.getTournamentDetails(match.tournamentId);
  }

  async getMyTournaments(userId: string) {
    return this.prisma.tournament.findMany({
      where: { participants: { some: { userId } } },
      include: { _count: { select: { participants: true } } },
      orderBy: { startDate: 'desc' },
      take: 10,
    });
  }

  private nextPowerOfTwo(n: number): number {
    if (n <= 0) return 1;
    return Math.pow(2, Math.ceil(Math.log2(n)));
  }
}
