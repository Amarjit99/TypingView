import { Injectable, Inject, NotFoundException, BadRequestException, ForbiddenException, Logger } from '@nestjs/common';
import { PRISMA_CLIENT } from '../../../common/modules/prisma.module';
import { PrismaClient } from '@typingmaster/database';

@Injectable()
export class LeagueService {
  private readonly logger = new Logger(LeagueService.name);

  constructor(@Inject(PRISMA_CLIENT) private prisma: PrismaClient) {}

  async createLeague(userId: string, name: string, description: string, isPublic: boolean = false) {
    const code = this.generateCode();

    const league = await this.prisma.league.create({
      data: {
        name,
        description,
        code,
        creatorId: userId,
        isPublic,
      },
    });

    await this.prisma.leagueMember.create({
      data: {
        leagueId: league.id,
        userId,
        role: 'OWNER',
      },
    });

    await this.createSeason(league.id);

    return this.getLeagueDetails(league.id);
  }

  async joinLeague(userId: string, code: string) {
    const league = await this.prisma.league.findUnique({
      where: { code },
      include: { members: true },
    });

    if (!league) throw new NotFoundException('League not found');
    if (league.status !== 'ACTIVE') throw new BadRequestException('League is not active');
    if (league.members.length >= league.maxMembers) throw new BadRequestException('League is full');

    const existingMember = league.members.find((m: any) => m.userId === userId);
    if (existingMember) throw new BadRequestException('Already a member');

    return this.prisma.leagueMember.create({
      data: {
        leagueId: league.id,
        userId,
        role: 'MEMBER',
      },
    });
  }

  async leaveLeague(userId: string, leagueId: string) {
    const member = await this.prisma.leagueMember.findFirst({
      where: { leagueId, userId },
    });

    if (!member) throw new NotFoundException('Not a member');
    if (member.role === 'OWNER') throw new ForbiddenException('Owner cannot leave. Transfer ownership or delete.');

    return this.prisma.leagueMember.delete({ where: { id: member.id } });
  }

  async getMyLeagues(userId: string) {
    return this.prisma.league.findMany({
      where: { members: { some: { userId } } },
      include: {
        members: {
          include: { user: { select: { id: true, username: true, avatarUrl: true, characterClass: true } } },
        },
        season: { where: { status: 'ACTIVE' }, take: 1 },
      },
    });
  }

  async getLeagueDetails(leagueId: string) {
    const league = await this.prisma.league.findUnique({
      where: { id: leagueId },
      include: {
        members: {
          orderBy: { xpEarned: 'desc' },
          include: {
            user: {
              select: {
                id: true,
                username: true,
                displayName: true,
                avatarUrl: true,
                characterClass: true,
                characterLevel: true,
                level: true,
              },
            },
          },
        },
        season: { where: { status: 'ACTIVE' }, take: 1 },
      },
    });

    if (!league) throw new NotFoundException('League not found');
    return league;
  }

  async getPublicLeagues(limit = 20) {
    return this.prisma.league.findMany({
      where: { isPublic: true, status: 'ACTIVE' },
      include: { _count: { select: { members: true } } },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  }

  async updateMemberStats(userId: string, leagueId: string, wpm: number, accuracy: number, xp: number) {
    const member = await this.prisma.leagueMember.findFirst({
      where: { leagueId, userId },
    });

    if (!member) return null;

    const season = await this.prisma.leagueSeason.findFirst({
      where: { leagueId, status: 'ACTIVE' },
    });

    const updated = await this.prisma.leagueMember.update({
      where: { id: member.id },
      data: {
        totalWpm: member.totalWpm + wpm,
        totalAccuracy:
          member.totalSessions === 0
            ? accuracy
            : (member.totalAccuracy * member.totalSessions + accuracy) / (member.totalSessions + 1),
        totalSessions: member.totalSessions + 1,
        xpEarned: member.xpEarned + xp,
      },
    });

    if (season) {
      await this.prisma.leagueSeasonScore.upsert({
        where: { seasonId_userId: { seasonId: season.id, userId } },
        update: {
          wpm: { increment: wpm },
          sessions: { increment: 1 },
          xpEarned: { increment: xp },
        },
        create: {
          seasonId: season.id,
          userId,
          wpm,
          accuracy,
          sessions: 1,
          xpEarned: xp,
        },
      });
    }

    await this.recalculateRanks(leagueId);

    return updated;
  }

  async getSeasonLeaderboard(leagueId: string, seasonId?: string) {
    let activeSeasonId = seasonId;
    if (!activeSeasonId) {
      const season = await this.prisma.leagueSeason.findFirst({
        where: { leagueId, status: 'ACTIVE' },
      });
      activeSeasonId = season?.id;
    }

    if (!activeSeasonId) return [];

    return this.prisma.leagueSeasonScore.findMany({
      where: { seasonId: activeSeasonId },
      orderBy: { xpEarned: 'desc' },
      include: {
        user: {
          select: { id: true, username: true, displayName: true, avatarUrl: true, level: true },
        },
      },
    });
  }

  async createSeason(leagueId: string) {
    const now = new Date();
    const endDate = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    const weekNumber = Math.ceil((endDate.getTime() - new Date(0).getTime()) / (7 * 24 * 60 * 60 * 1000));

    return this.prisma.leagueSeason.create({
      data: {
        leagueId,
        name: `Week ${weekNumber}`,
        startDate: now,
        endDate,
        status: 'ACTIVE',
      },
    });
  }

  async endSeason(leagueId: string) {
    const season = await this.prisma.leagueSeason.findFirst({
      where: { leagueId, status: 'ACTIVE' },
    });

    if (season) {
      await this.prisma.leagueSeason.update({
        where: { id: season.id },
        data: { status: 'COMPLETED' },
      });
    }

    return this.createSeason(leagueId);
  }

  private generateCode(): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let result = '';
    for (let i = 0; i < 6; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  }

  private async recalculateRanks(leagueId: string) {
    const members = await this.prisma.leagueMember.findMany({
      where: { leagueId },
      orderBy: { xpEarned: 'desc' },
    });

    const updates = members.map((m: any, i: number) =>
      this.prisma.leagueMember.update({
        where: { id: m.id },
        data: { rank: i + 1 },
      }),
    );

    await this.prisma.$transaction(updates);
  }
}
