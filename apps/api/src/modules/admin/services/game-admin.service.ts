import { Injectable, NotFoundException, BadRequestException, Inject, Logger } from '@nestjs/common';
import { PRISMA_CLIENT } from '../../../common/modules/prisma.module';
import { PrismaClient } from '@typingmaster/database';

@Injectable()
export class GameAdminService {
  private readonly logger = new Logger(GameAdminService.name);
  constructor(@Inject(PRISMA_CLIENT) private prisma: PrismaClient) {}

  // ─── Bosses ────────────────────────────────────────────────
  async getBosses() {
    const bosses = await this.prisma.boss.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        _count: { select: { battles: true } },
      },
    });
    return bosses.map((b) => ({
      ...b,
      battlesPlayed: b._count.battles,
      winRate: 0,
    }));
  }

  async createBoss(data: any) {
    return this.prisma.boss.create({ data });
  }

  async updateBoss(id: string, data: any) {
    const boss = await this.prisma.boss.findUnique({ where: { id } });
    if (!boss) throw new NotFoundException('Boss not found');
    return this.prisma.boss.update({ where: { id }, data });
  }

  async deleteBoss(id: string) {
    const boss = await this.prisma.boss.findUnique({ where: { id } });
    if (!boss) throw new NotFoundException('Boss not found');
    await this.prisma.boss.delete({ where: { id } });
    return { message: 'Boss deleted' };
  }

  // ─── Power-Ups ─────────────────────────────────────────────
  async getPowerUps() {
    return this.prisma.powerUp.findMany({ orderBy: { name: 'asc' } });
  }

  async createPowerUp(data: any) {
    return this.prisma.powerUp.create({ data });
  }

  async updatePowerUp(id: string, data: any) {
    const record = await this.prisma.powerUp.findUnique({ where: { id } });
    if (!record) throw new NotFoundException('Power-up not found');
    return this.prisma.powerUp.update({ where: { id }, data });
  }

  async deletePowerUp(id: string) {
    const record = await this.prisma.powerUp.findUnique({ where: { id } });
    if (!record) throw new NotFoundException('Power-up not found');
    await this.prisma.powerUp.delete({ where: { id } });
    return { message: 'Power-up deleted' };
  }

  // ─── Skins ─────────────────────────────────────────────────
  async getSkins() {
    const skins = await this.prisma.skin.findMany({
      orderBy: { createdAt: 'desc' },
      include: { _count: { select: { userSkins: true } } },
    });
    return skins.map((s) => ({
      ...s,
      ownedCount: s._count.userSkins,
    }));
  }

  async createSkin(data: any) {
    return this.prisma.skin.create({ data });
  }

  async updateSkin(id: string, data: any) {
    const record = await this.prisma.skin.findUnique({ where: { id } });
    if (!record) throw new NotFoundException('Skin not found');
    return this.prisma.skin.update({ where: { id }, data });
  }

  async deleteSkin(id: string) {
    const record = await this.prisma.skin.findUnique({ where: { id } });
    if (!record) throw new NotFoundException('Skin not found');
    await this.prisma.skin.delete({ where: { id } });
    return { message: 'Skin deleted' };
  }

  // ─── Daily Challenges ──────────────────────────────────────
  async getChallenges() {
    return this.prisma.dailyChallenge.findMany({
      orderBy: [{ day: 'desc' }],
      include: { _count: { select: { userProgress: true } } },
    });
  }

  async updateChallenge(id: string, data: any) {
    const record = await this.prisma.dailyChallenge.findUnique({ where: { id } });
    if (!record) throw new NotFoundException('Challenge not found');
    return this.prisma.dailyChallenge.update({ where: { id }, data });
  }

  // ─── Events ────────────────────────────────────────────────
  async getEvents() {
    return this.prisma.event.findMany({
      orderBy: { createdAt: 'desc' },
      include: { _count: { select: { participants: true } } },
    });
  }

  async createEvent(data: any) {
    return this.prisma.event.create({ data });
  }

  async updateEvent(id: string, data: any) {
    const record = await this.prisma.event.findUnique({ where: { id } });
    if (!record) throw new NotFoundException('Event not found');
    return this.prisma.event.update({ where: { id }, data });
  }

  async deleteEvent(id: string) {
    const record = await this.prisma.event.findUnique({ where: { id } });
    if (!record) throw new NotFoundException('Event not found');
    await this.prisma.event.delete({ where: { id } });
    return { message: 'Event deleted' };
  }

  // ─── Tournaments ───────────────────────────────────────────
  async getTournaments() {
    return this.prisma.tournament.findMany({ orderBy: { startDate: 'desc' } });
  }

  async updateTournament(id: string, data: any) {
    const record = await this.prisma.tournament.findUnique({ where: { id } });
    if (!record) throw new NotFoundException('Tournament not found');
    return this.prisma.tournament.update({ where: { id }, data });
  }

  // ─── Analytics ─────────────────────────────────────────────
  async getGameAnalytics() {
    const [totalBosses, totalPowerUps, totalSkins, totalEvents, totalTournaments, totalBattles] =
      await Promise.all([
        this.prisma.boss.count(),
        this.prisma.powerUp.count(),
        this.prisma.skin.count(),
        this.prisma.event.count(),
        this.prisma.tournament.count(),
        this.prisma.bossBattle.count(),
      ]);

    const victories = await this.prisma.bossBattle.count({ where: { status: 'VICTORY' } });

    return {
      totalBosses,
      totalPowerUps,
      totalSkins,
      totalEvents,
      totalTournaments,
      totalBattles,
      totalVictories: victories,
      winRate: totalBattles > 0 ? Math.round((victories / totalBattles) * 100) : 0,
    };
  }
}
