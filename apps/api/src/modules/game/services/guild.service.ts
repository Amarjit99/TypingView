import { Injectable, Inject, NotFoundException, BadRequestException, ForbiddenException, Logger } from '@nestjs/common';
import { PRISMA_CLIENT } from '../../../common/modules/prisma.module';
import { PrismaClient } from '@typingmaster/database';

@Injectable()
export class GuildService {
  private readonly logger = new Logger(GuildService.name);

  constructor(@Inject(PRISMA_CLIENT) private prisma: PrismaClient) {}

  async createGuild(userId: string, name: string, tag: string, description: string, isOpen?: boolean, minWpm?: number, minAccuracy?: number) {
    const existing = await this.prisma.guild.findFirst({
      where: { OR: [{ name }, { tag: tag.toUpperCase() }] },
    });
    if (existing) throw new BadRequestException('Guild name or tag already taken');

    const guild = await this.prisma.guild.create({
      data: { name, tag: tag.toUpperCase(), description, isOpen, minWpm, minAccuracy, memberCount: 1 },
    });

    await this.prisma.guildMember.create({
      data: { guildId: guild.id, userId, role: 'LEADER' },
    });

    return this.getGuild(guild.id);
  }

  async joinGuild(userId: string, guildId: string) {
    const guild = await this.prisma.guild.findUnique({ where: { id: guildId } });
    if (!guild) throw new NotFoundException('Guild not found');
    if (!guild.isOpen) throw new BadRequestException('Guild is not open for applications');
    if (guild.memberCount >= guild.maxMembers) throw new BadRequestException('Guild is full');

    const existing = await this.prisma.guildMember.findFirst({ where: { guildId, userId } });
    if (existing) throw new BadRequestException('Already a member of this guild');

    await this.prisma.guildMember.create({
      data: { guildId, userId, role: 'MEMBER' },
    });

    await this.prisma.guild.update({
      where: { id: guildId },
      data: { memberCount: { increment: 1 } },
    });

    return this.getGuild(guildId);
  }

  async leaveGuild(userId: string, guildId: string) {
    const member = await this.prisma.guildMember.findFirst({ where: { guildId, userId } });
    if (!member) throw new NotFoundException('Not a member');
    if (member.role === 'LEADER') throw new ForbiddenException('Leader cannot leave. Transfer ownership first.');

    await this.prisma.guildMember.delete({ where: { id: member.id } });
    await this.prisma.guild.update({
      where: { id: guildId },
      data: { memberCount: { decrement: 1 } },
    });

    return { message: 'Left guild successfully' };
  }

  async getMyGuild(userId: string) {
    const membership = await this.prisma.guildMember.findFirst({
      where: { userId },
      include: {
        guild: {
          include: {
            members: {
              orderBy: { role: 'asc' },
              include: { guild: false },
            },
          },
        },
      },
    });
    return membership;
  }

  async getGuild(guildId: string) {
    const guild = await this.prisma.guild.findUnique({
      where: { id: guildId },
      include: {
        members: {
          orderBy: { xpEarned: 'desc' },
          take: 50,
        },
      },
    });
    if (!guild) throw new NotFoundException('Guild not found');
    return guild;
  }

  async searchGuilds(query: string) {
    return this.prisma.guild.findMany({
      where: {
        OR: [
          { name: { contains: query, mode: 'insensitive' } },
          { tag: { contains: query, mode: 'insensitive' } },
        ],
      },
      orderBy: { rank: 'asc' },
      take: 20,
    });
  }

  async getLeaderboard() {
    return this.prisma.guild.findMany({
      orderBy: [{ rank: 'asc' }, { xp: 'desc' }],
      take: 100,
    });
  }

  async updateMemberRole(userId: string, guildId: string, targetUserId: string, role: string) {
    const sender = await this.prisma.guildMember.findFirst({ where: { guildId, userId } });
    if (!sender) throw new NotFoundException('Not a member');
    if (sender.role === 'MEMBER') throw new ForbiddenException('Not authorized');

    const target = await this.prisma.guildMember.findFirst({ where: { guildId, userId: targetUserId } });
    if (!target) throw new NotFoundException('Target user not found in guild');

    if (target.role === 'LEADER') throw new ForbiddenException('Cannot change leader role');

    return this.prisma.guildMember.update({
      where: { id: target.id },
      data: { role },
    });
  }

  async invitePlayer(guildId: string, userId: string, targetUserId: string, message?: string) {
    const member = await this.prisma.guildMember.findFirst({ where: { guildId, userId } });
    if (!member || member.role === 'MEMBER') throw new ForbiddenException('Not authorized');

    const existing = await this.prisma.guildInvitation.findFirst({
      where: { guildId, userId: targetUserId, status: 'PENDING' },
    });
    if (existing) throw new BadRequestException('Invitation already sent');

    return this.prisma.guildInvitation.create({
      data: { guildId, userId: targetUserId, message },
    });
  }

  async getInvitations(userId: string) {
    return this.prisma.guildInvitation.findMany({
      where: { userId, status: 'PENDING' },
      include: {
        guild: { select: { id: true, name: true, tag: true, level: true, memberCount: true } },
      },
    });
  }

  async respondToInvitation(userId: string, invitationId: string, accept: boolean) {
    const inv = await this.prisma.guildInvitation.findUnique({ where: { id: invitationId } });
    if (!inv) throw new NotFoundException('Invitation not found');
    if (inv.userId !== userId) throw new ForbiddenException('Not your invitation');

    if (accept) {
      await this.joinGuild(userId, inv.guildId);
    }

    return this.prisma.guildInvitation.update({
      where: { id: invitationId },
      data: { status: accept ? 'ACCEPTED' : 'DECLINED' },
    });
  }

  async createGuildBattle(userId: string, guildId: string, opponentGuildId: string, battleType: string) {
    const member = await this.prisma.guildMember.findFirst({ where: { guildId, userId } });
    if (!member || member.role === 'MEMBER') throw new ForbiddenException('Not authorized');

    const opponent = await this.prisma.guild.findUnique({ where: { id: opponentGuildId } });
    if (!opponent) throw new NotFoundException('Opponent guild not found');

    return this.prisma.guildBattle.create({
      data: { guild1Id: guildId, guild2Id: opponentGuildId, type: battleType },
    });
  }
}
