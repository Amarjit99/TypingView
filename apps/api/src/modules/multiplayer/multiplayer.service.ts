import { Injectable, NotFoundException, BadRequestException, ConflictException, ForbiddenException, Inject, Logger } from '@nestjs/common';
import { PRISMA_CLIENT } from '../../common/modules/prisma.module';
import { PrismaClient } from '@typingmaster/database';
import { MatchType, MatchStatus, TournamentStatus } from '@typingmaster/types';
import { CreateMatchInput, CreateTournamentInput } from '@typingmaster/validation';
import { generateRandomToken } from '@typingmaster/utils';
import { getSkipTake } from '@typingmaster/utils';

@Injectable()
export class MultiplayerService {
  private readonly logger = new Logger(MultiplayerService.name);

  constructor(@Inject(PRISMA_CLIENT) private prisma: PrismaClient) {}

  async createMatch(userId: string, input: CreateMatchInput) {
    const roomCode = input.type === MatchType.PRIVATE
      ? generateRandomToken(3).toUpperCase().slice(0, 6)
      : undefined;

    const match = await this.prisma.multiplayerMatch.create({
      data: {
        type: input.type,
        maxPlayers: input.maxPlayers,
        duration: input.duration,
        minWpm: input.minWpm,
        maxWpm: input.maxWpm,
        title: input.title,
        roomCode,
        players: {
          create: {
            userId,
            isReady: true,
          },
        },
      },
      include: {
        players: {
          include: {
            user: {
              select: { id: true, username: true, displayName: true, avatarUrl: true },
            },
          },
        },
      },
    });

    return this.formatMatch(match);
  }

  async listMatches(params: {
    type?: MatchType;
    status?: MatchStatus;
    page?: number;
    limit?: number;
  }) {
    const { type, status, page = 1, limit = 20 } = params;
    const where: any = {};
    if (type) where.type = type;
    if (status) where.status = status;

    const { skip, take } = getSkipTake(page, limit);

    const [matches, total] = await Promise.all([
      this.prisma.multiplayerMatch.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          players: {
            include: {
              user: {
                select: { id: true, username: true, displayName: true, avatarUrl: true },
              },
            },
          },
        },
      }),
      this.prisma.multiplayerMatch.count({ where }),
    ]);

    return {
      data: matches.map((m) => this.formatMatch(m)),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        hasNext: page < Math.ceil(total / limit),
        hasPrev: page > 1,
      },
    };
  }

  async getMatch(matchId: string) {
    const match = await this.prisma.multiplayerMatch.findUnique({
      where: { id: matchId },
      include: {
        players: {
          include: {
            user: {
              select: { id: true, username: true, displayName: true, avatarUrl: true },
            },
          },
        },
      },
    });

    if (!match) throw new NotFoundException('Match not found');
    return this.formatMatch(match);
  }

  async joinMatch(userId: string, matchId: string, roomCode?: string) {
    const match = await this.prisma.multiplayerMatch.findUnique({
      where: { id: matchId },
      include: { players: true },
    });

    if (!match) throw new NotFoundException('Match not found');

    if (match.type === MatchType.PRIVATE) {
      if (!roomCode || match.roomCode !== roomCode) {
        throw new ForbiddenException('Invalid room code');
      }
    }

    if (match.status !== MatchStatus.WAITING) {
      throw new BadRequestException('Match is no longer accepting players');
    }

    if (match.players.length >= match.maxPlayers) {
      throw new BadRequestException('Match is full');
    }

    const alreadyJoined = match.players.some((p) => p.userId === userId);
    if (alreadyJoined) {
      throw new ConflictException('Already joined this match');
    }

    const updated = await this.prisma.multiplayerMatch.update({
      where: { id: matchId },
      data: {
        players: {
          create: { userId },
        },
      },
      include: {
        players: {
          include: {
            user: {
              select: { id: true, username: true, displayName: true, avatarUrl: true },
            },
          },
        },
      },
    });

    return this.formatMatch(updated);
  }

  async leaveMatch(userId: string, matchId: string) {
    const match = await this.prisma.multiplayerMatch.findUnique({
      where: { id: matchId },
      include: { players: true },
    });

    if (!match) throw new NotFoundException('Match not found');

    const player = match.players.find((p) => p.userId === userId);
    if (!player) throw new BadRequestException('Not a participant');

    if (match.status === MatchStatus.IN_PROGRESS || match.status === MatchStatus.FINISHED) {
      throw new BadRequestException('Cannot leave a match that is in progress or finished');
    }

    await this.prisma.matchPlayer.delete({
      where: { matchId_userId: { matchId, userId } },
    });

    const remainingPlayers = await this.prisma.matchPlayer.count({ where: { matchId } });

    if (remainingPlayers === 0) {
      await this.prisma.multiplayerMatch.update({
        where: { id: matchId },
        data: { status: MatchStatus.CANCELLED },
      });
    }

    return { message: 'Left match successfully' };
  }

  async startMatch(userId: string, matchId: string) {
    const match = await this.prisma.multiplayerMatch.findUnique({
      where: { id: matchId },
      include: {
        players: {
          orderBy: { joinedAt: 'asc' },
        },
      },
    });

    if (!match) throw new NotFoundException('Match not found');

    const host = match.players[0];
    if (!host || host.userId !== userId) {
      throw new ForbiddenException('Only the host can start the match');
    }

    if (match.status !== MatchStatus.WAITING) {
      throw new BadRequestException('Match has already started or finished');
    }

    const updated = await this.prisma.multiplayerMatch.update({
      where: { id: matchId },
      data: {
        status: MatchStatus.IN_PROGRESS,
        startedAt: new Date(),
      },
      include: {
        players: {
          include: {
            user: {
              select: { id: true, username: true, displayName: true, avatarUrl: true },
            },
          },
        },
      },
    });

    return this.formatMatch(updated);
  }

  async submitResult(
    userId: string,
    matchId: string,
    result: { wpm: number; accuracy: number; progress: number; errors: number },
  ) {
    const match = await this.prisma.multiplayerMatch.findUnique({
      where: { id: matchId },
      include: { players: true },
    });

    if (!match) throw new NotFoundException('Match not found');
    if (match.status !== MatchStatus.IN_PROGRESS) {
      throw new BadRequestException('Match is not in progress');
    }

    const player = match.players.find((p) => p.userId === userId);
    if (!player) throw new BadRequestException('Not a participant');

    const accuracy = Math.round(result.accuracy * 100) / 100;
    const score = Math.round(result.wpm * accuracy * (result.progress / 100));

    await this.prisma.matchPlayer.update({
      where: { matchId_userId: { matchId, userId } },
      data: {
        wpm: result.wpm,
        accuracy,
        progress: result.progress,
        score,
        finishedAt: new Date(),
      },
    });

    const finishedPlayers = await this.prisma.matchPlayer.count({
      where: { matchId, finishedAt: { not: null } },
    });

    if (finishedPlayers >= match.players.length) {
      const allPlayers = await this.prisma.matchPlayer.findMany({
        where: { matchId },
        orderBy: { score: 'desc' },
      });

      await Promise.all(
        allPlayers.map((p, index) =>
          this.prisma.matchPlayer.update({
            where: { id: p.id },
            data: { rank: index + 1 },
          }),
        ),
      );

      await this.prisma.multiplayerMatch.update({
        where: { id: matchId },
        data: {
          status: MatchStatus.FINISHED,
          finishedAt: new Date(),
        },
      });
    }

    return { score, wpm: result.wpm, accuracy, progress: result.progress };
  }

  async getLeaderboard(params: {
    type: 'global' | 'weekly' | 'monthly' | 'friends';
    userId?: string;
    page?: number;
    limit?: number;
  }) {
    const { type, userId, page = 1, limit = 20 } = params;
    const { skip, take } = getSkipTake(page, limit);

    let dateFilter: Date | undefined;
    const now = new Date();

    if (type === 'weekly') {
      dateFilter = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    } else if (type === 'monthly') {
      dateFilter = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    }

    const matchWhere: any = { status: MatchStatus.FINISHED };
    if (dateFilter) {
      matchWhere.finishedAt = { gte: dateFilter };
    }

    let userIds: string[] | undefined;
    if (type === 'friends' && userId) {
      const friends = await this.prisma.friend.findMany({
        where: {
          OR: [
            { userId, status: 'ACCEPTED' },
            { friendId: userId, status: 'ACCEPTED' },
          ],
        },
        select: { userId: true, friendId: true },
      });
      const friendIds = new Set<string>();
      friends.forEach((f) => {
        if (f.userId === userId) friendIds.add(f.friendId);
        if (f.friendId === userId) friendIds.add(f.userId);
      });
      friendIds.add(userId);
      userIds = Array.from(friendIds);
    }

    const playerWhere: any = {
      match: matchWhere,
      finishedAt: { not: null },
      rank: { not: null },
    };
    if (userIds) {
      playerWhere.userId = { in: userIds };
    }

    const [entries, total] = await Promise.all([
      this.prisma.matchPlayer.findMany({
        where: playerWhere,
        orderBy: { score: 'desc' },
        skip,
        take,
        include: {
          user: {
            select: { id: true, username: true, displayName: true, avatarUrl: true, level: true },
          },
        },
      }),
      this.prisma.matchPlayer.count({ where: playerWhere }),
    ]);

    const data = entries.map((entry, index) => ({
      userId: entry.userId,
      username: entry.user.username,
      displayName: entry.user.displayName,
      avatarUrl: entry.user.avatarUrl,
      rank: skip + index + 1,
      score: entry.score,
      wpm: entry.wpm,
      accuracy: entry.accuracy,
      level: entry.user.level,
    }));

    return {
      id: `leaderboard-${type}`,
      name: `${type.charAt(0).toUpperCase() + type.slice(1)} Leaderboard`,
      type,
      entries: data,
      updatedAt: new Date(),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        hasNext: page < Math.ceil(total / limit),
        hasPrev: page > 1,
      },
    };
  }

  async createTournament(userId: string, input: CreateTournamentInput) {
    const tournament = await this.prisma.tournament.create({
      data: {
        name: input.name,
        description: input.description,
        maxPlayers: input.maxPlayers,
        minWpm: input.minWpm,
        startDate: new Date(input.startDate),
        endDate: new Date(input.endDate),
        registrationEndDate: new Date(input.registrationEndDate),
        prize: input.prize,
        rules: input.rules ?? [],
        bracket: { rounds: [] },
      },
    });

    return tournament;
  }

  async listTournaments(params: {
    status?: TournamentStatus;
    page?: number;
    limit?: number;
  }) {
    const { status, page = 1, limit = 20 } = params;
    const where: any = {};
    if (status) where.status = status;

    const { skip, take } = getSkipTake(page, limit);

    const [tournaments, total] = await Promise.all([
      this.prisma.tournament.findMany({
        where,
        skip,
        take,
        orderBy: { startDate: 'desc' },
      }),
      this.prisma.tournament.count({ where }),
    ]);

    return {
      data: tournaments,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        hasNext: page < Math.ceil(total / limit),
        hasPrev: page > 1,
      },
    };
  }

  async getTournament(tournamentId: string) {
    const tournament = await this.prisma.tournament.findUnique({
      where: { id: tournamentId },
    });

    if (!tournament) throw new NotFoundException('Tournament not found');
    return tournament;
  }

  async joinTournament(userId: string, tournamentId: string) {
    const tournament = await this.prisma.tournament.findUnique({
      where: { id: tournamentId },
    });

    if (!tournament) throw new NotFoundException('Tournament not found');

    if (tournament.status !== TournamentStatus.UPCOMING && tournament.status !== TournamentStatus.REGISTRATION) {
      throw new BadRequestException('Tournament is not accepting registrations');
    }

    if (new Date() > (tournament as any).registrationEnd && new Date() > (tournament as any).registrationEndDate) {
      throw new BadRequestException('Registration period has ended');
    }

    const existingMatch = await this.prisma.multiplayerMatch.findFirst({
      where: {
        type: MatchType.TOURNAMENT,
        status: { in: [MatchStatus.WAITING, MatchStatus.IN_PROGRESS] },
        players: { some: { userId } },
      },
    });

    if (existingMatch) {
      throw new ConflictException('Already registered for this tournament');
    }

    const match = await this.prisma.multiplayerMatch.create({
      data: {
        type: MatchType.TOURNAMENT,
        status: MatchStatus.WAITING,
        duration: 30,
        maxPlayers: tournament.maxPlayers,
        text: '',
        title: tournament.name,
        players: {
          create: { userId },
        },
      },
      include: {
        players: {
          include: {
            user: {
              select: { id: true, username: true, displayName: true, avatarUrl: true },
            },
          },
        },
      },
    });

    return this.formatMatch(match);
  }

  async getTournamentBracket(tournamentId: string) {
    const tournament = await this.prisma.tournament.findUnique({
      where: { id: tournamentId },
    });

    if (!tournament) throw new NotFoundException('Tournament not found');
    return tournament.bracket;
  }

  private formatMatch(match: any) {
    return {
      id: match.id,
      type: match.type,
      status: match.status,
      text: match.text,
      duration: match.duration,
      startedAt: match.startedAt,
      finishedAt: match.finishedAt,
      maxPlayers: match.maxPlayers,
      minWpm: match.minWpm,
      maxWpm: match.maxWpm,
      roomCode: match.roomCode,
      title: match.title,
      createdAt: match.createdAt,
      players: match.players?.map((p: any) => ({
        userId: p.userId,
        username: p.user?.username,
        displayName: p.user?.displayName,
        avatarUrl: p.user?.avatarUrl,
        wpm: p.wpm,
        accuracy: p.accuracy,
        progress: p.progress,
        isReady: p.isReady,
        isSpectator: p.isSpectator,
        finishedAt: p.finishedAt,
        rank: p.rank,
        score: p.score,
      })),
    };
  }
}
