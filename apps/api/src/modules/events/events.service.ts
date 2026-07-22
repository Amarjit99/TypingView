import { Injectable, NotFoundException, BadRequestException, ForbiddenException, Inject } from '@nestjs/common';
import { PRISMA_CLIENT } from '../../common/modules/prisma.module';
import { PrismaClient } from '@typingmaster/database';

@Injectable()
export class EventsService {
  constructor(@Inject(PRISMA_CLIENT) private prisma: PrismaClient) {}

  async list(params: { type?: string; status?: string; page?: number; limit?: number }) {
    const { type, status, page = 1, limit = 20 } = params;
    const where: any = { deletedAt: null };
    if (type) where.type = type;
    if (status) where.status = status;

    const [items, total] = await Promise.all([
      this.prisma.event.findMany({
        where,
        orderBy: { startDate: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          _count: { select: { participants: true } },
        },
      }),
      this.prisma.event.count({ where }),
    ]);

    return { items, total, page, limit };
  }

  async getActive() {
    const now = new Date();
    const items = await this.prisma.event.findMany({
      where: {
        deletedAt: null,
        status: 'PUBLISHED',
        startDate: { lte: now },
        endDate: { gte: now },
      },
      orderBy: { endDate: 'asc' },
      include: {
        _count: { select: { participants: true } },
      },
    });
    return items;
  }

  async getById(id: string) {
    const event = await this.prisma.event.findFirst({
      where: { id, deletedAt: null },
      include: {
        _count: { select: { participants: true } },
        leaderboard: {
          orderBy: { score: 'desc' },
          take: 50,
        },
      },
    });
    if (!event) throw new NotFoundException('Event not found');
    return event;
  }

  async create(data: {
    title: string;
    description: string;
    type: string;
    status?: string;
    startDate: string;
    endDate: string;
    rewards?: any;
    rules?: any;
    bannerUrl?: string;
    maxParticipants?: number;
    isFeatured?: boolean;
    createdBy: string;
  }) {
    return this.prisma.event.create({
      data: {
        title: data.title,
        description: data.description,
        type: data.type,
        status: data.status ?? 'DRAFT',
        startDate: new Date(data.startDate),
        endDate: new Date(data.endDate),
        rewards: data.rewards ?? {},
        rules: data.rules ?? [],
        bannerUrl: data.bannerUrl,
        maxParticipants: data.maxParticipants,
        isFeatured: data.isFeatured ?? false,
        createdBy: data.createdBy,
      },
    });
  }

  async update(id: string, data: any) {
    const event = await this.prisma.event.findFirst({ where: { id, deletedAt: null } });
    if (!event) throw new NotFoundException('Event not found');

    const updateData: any = {};
    if (data.title !== undefined) updateData.title = data.title;
    if (data.description !== undefined) updateData.description = data.description;
    if (data.type !== undefined) updateData.type = data.type;
    if (data.status !== undefined) updateData.status = data.status;
    if (data.startDate !== undefined) updateData.startDate = new Date(data.startDate);
    if (data.endDate !== undefined) updateData.endDate = new Date(data.endDate);
    if (data.rewards !== undefined) updateData.rewards = data.rewards;
    if (data.rules !== undefined) updateData.rules = data.rules;
    if (data.bannerUrl !== undefined) updateData.bannerUrl = data.bannerUrl;
    if (data.maxParticipants !== undefined) updateData.maxParticipants = data.maxParticipants;
    if (data.isFeatured !== undefined) updateData.isFeatured = data.isFeatured;

    return this.prisma.event.update({ where: { id }, data: updateData });
  }

  async remove(id: string) {
    const event = await this.prisma.event.findFirst({ where: { id, deletedAt: null } });
    if (!event) throw new NotFoundException('Event not found');
    return this.prisma.event.update({ where: { id }, data: { deletedAt: new Date() } });
  }

  async join(userId: string, eventId: string) {
    const event = await this.prisma.event.findFirst({ where: { id: eventId, deletedAt: null } });
    if (!event) throw new NotFoundException('Event not found');
    if (event.status !== 'PUBLISHED') throw new BadRequestException('Event is not open for registration');
    if (new Date() < event.startDate) throw new BadRequestException('Event has not started yet');
    if (new Date() > event.endDate) throw new BadRequestException('Event has ended');

    const existing = await this.prisma.eventParticipant.findUnique({
      where: { eventId_userId: { eventId, userId } },
    });
    if (existing) throw new BadRequestException('Already joined this event');

    if (event.maxParticipants) {
      const count = await this.prisma.eventParticipant.count({ where: { eventId } });
      if (count >= event.maxParticipants) throw new BadRequestException('Event is full');
    }

    return this.prisma.eventParticipant.create({
      data: { eventId, userId },
    });
  }

  async leave(userId: string, eventId: string) {
    const participant = await this.prisma.eventParticipant.findUnique({
      where: { eventId_userId: { eventId, userId } },
    });
    if (!participant) throw new NotFoundException('Not a participant of this event');

    await this.prisma.eventParticipant.delete({ where: { id: participant.id } });
    await this.prisma.eventLeaderboardEntry.deleteMany({
      where: { eventId, userId },
    });

    return { left: true };
  }

  async submitScore(userId: string, eventId: string, score: { wpm: number; accuracy: number }) {
    const event = await this.prisma.event.findFirst({ where: { id: eventId, deletedAt: null } });
    if (!event) throw new NotFoundException('Event not found');
    if (new Date() > event.endDate) throw new BadRequestException('Event has ended');

    const participant = await this.prisma.eventParticipant.findUnique({
      where: { eventId_userId: { eventId, userId } },
    });
    if (!participant) throw new BadRequestException('You must join the event before submitting a score');

    const calcScore = Math.round(score.wpm * (score.accuracy / 100));

    await this.prisma.$transaction(async (tx) => {
      await tx.eventParticipant.update({
        where: { id: participant.id },
        data: { score: calcScore, completedAt: new Date() },
      });

      await tx.eventLeaderboardEntry.upsert({
        where: { eventId_userId: { eventId, userId } },
        create: {
          eventId,
          userId,
          wpm: score.wpm,
          accuracy: score.accuracy,
          score: calcScore,
        },
        update: {
          wpm: score.wpm,
          accuracy: score.accuracy,
          score: calcScore,
        },
      });

      const entries = await tx.eventLeaderboardEntry.findMany({
        where: { eventId },
        orderBy: { score: 'desc' },
      });
      for (let i = 0; i < entries.length; i++) {
        await tx.eventLeaderboardEntry.update({
          where: { id: entries[i].id },
          data: { rank: i + 1 },
        });
      }
    });

    return this.getById(eventId);
  }

  async getUpcoming() {
    const now = new Date();
    return this.prisma.event.findMany({
      where: {
        deletedAt: null,
        status: 'PUBLISHED',
        startDate: { gt: now },
      },
      orderBy: { startDate: 'asc' },
      take: 5,
      include: {
        _count: { select: { participants: true } },
      },
    });
  }

  async getEventDetails(id: string, userId: string) {
    const event = await this.prisma.event.findFirst({
      where: { id, deletedAt: null },
      include: {
        _count: { select: { participants: true } },
        leaderboard: {
          orderBy: { score: 'desc' },
          take: 50,
          include: {
            user: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
          },
        },
      },
    });
    if (!event) throw new NotFoundException('Event not found');

    const participant = await this.prisma.eventParticipant.findUnique({
      where: { eventId_userId: { eventId: id, userId } },
    });

    return {
      ...event,
      userJoined: !!participant,
      userScore: participant?.score ?? null,
      userRank: participant?.rank ?? null,
    };
  }

  async getEventRewards(userId: string, eventId: string) {
    const event = await this.prisma.event.findFirst({ where: { id: eventId, deletedAt: null } });
    if (!event) throw new NotFoundException('Event not found');

    const entry = await this.prisma.eventLeaderboardEntry.findUnique({
      where: { eventId_userId: { eventId, userId } },
    });

    if (!entry) return null;

    const rewards = (event.rewards as any) || {};
    const rank = entry.rank;

    let tier;
    if (rank === 1) tier = 'firstPlace';
    else if (rank === 2) tier = 'secondPlace';
    else if (rank === 3) tier = 'thirdPlace';
    else if (rank <= 10) tier = 'topTen';
    else tier = 'participation';

    return {
      rank,
      tier,
      rewards: rewards[tier] ?? null,
      wpm: entry.wpm,
      accuracy: entry.accuracy,
      score: entry.score,
    };
  }
}
