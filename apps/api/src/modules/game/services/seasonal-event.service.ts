import { Injectable, Inject } from '@nestjs/common';

@Injectable()
export class SeasonalEventService {
  constructor(@Inject('PRISMA_CLIENT') private prisma: any) {}

  async getActiveEvents() {
    const now = new Date();
    return this.prisma.event.findMany({
      where: {
        status: 'ACTIVE',
        startDate: { lte: now },
        endDate: { gte: now },
      },
      include: { _count: { select: { participants: true } } },
    });
  }

  async getUpcomingEvents() {
    const now = new Date();
    return this.prisma.event.findMany({
      where: {
        status: { in: ['PUBLISHED', 'DRAFT'] },
        startDate: { gt: now },
      },
      orderBy: { startDate: 'asc' },
      take: 5,
    });
  }

  async joinEvent(userId: string, eventId: string) {
    const existing = await this.prisma.eventParticipant.findUnique({
      where: { eventId_userId: { eventId, userId } },
    });
    if (existing) throw new Error('Already joined');

    return this.prisma.eventParticipant.create({
      data: { eventId, userId },
    });
  }

  async getEventDetails(eventId: string, userId: string) {
    const event = await this.prisma.event.findUnique({
      where: { id: eventId },
      include: {
        _count: { select: { participants: true } },
      },
    });

    const participant = await this.prisma.eventParticipant.findUnique({
      where: { eventId_userId: { eventId, userId } },
    });

    const leaderboard = await this.prisma.eventLeaderboardEntry.findMany({
      where: { eventId },
      orderBy: { score: 'desc' },
      take: 10,
      include: {
        user: { select: { id: true, username: true, avatarUrl: true } },
      },
    });

    return { ...event, leaderboard, userJoined: !!participant };
  }

  async submitScore(userId: string, eventId: string, wpm: number, accuracy: number) {
    const score = Math.round(wpm * accuracy);

    const existing = await this.prisma.eventLeaderboardEntry.findUnique({
      where: { eventId_userId: { eventId, userId } },
    });

    const entry = await this.prisma.eventLeaderboardEntry.upsert({
      where: { eventId_userId: { eventId, userId } },
      update: {
        wpm: Math.max(wpm, existing?.wpm || 0),
        accuracy: Math.max(accuracy, existing?.accuracy || 0),
        score: Math.max(score, existing?.score || 0),
      },
      create: { eventId, userId, wpm, accuracy, score, rank: 0 },
    });

    // Recalculate ranks
    const entries = await this.prisma.eventLeaderboardEntry.findMany({
      where: { eventId },
      orderBy: { score: 'desc' },
    });
    for (let i = 0; i < entries.length; i++) {
      await this.prisma.eventLeaderboardEntry.update({
        where: { id: entries[i].id },
        data: { rank: i + 1 },
      });
    }

    return entry;
  }

  async getEventRewards(userId: string, eventId: string) {
    const event = await this.prisma.event.findUnique({ where: { id: eventId } });
    const entry = await this.prisma.eventLeaderboardEntry.findUnique({
      where: { eventId_userId: { eventId, userId } },
    });

    if (!entry || !event) return null;

    const rewards = (event.rewards as any) || {};
    const rank = entry.rank;

    if (rank === 1) return rewards.firstPlace;
    if (rank === 2) return rewards.secondPlace;
    if (rank === 3) return rewards.thirdPlace;
    if (rank <= 10) return rewards.topTen;
    return rewards.participation;
  }
}
