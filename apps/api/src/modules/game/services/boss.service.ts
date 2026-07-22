import { Injectable, NotFoundException, BadRequestException, Inject, Logger, ForbiddenException } from '@nestjs/common';
import { PRISMA_CLIENT } from '../../../common/modules/prisma.module';
import { PrismaClient } from '@typingmaster/database';

@Injectable()
export class BossService {
  private readonly logger = new Logger(BossService.name);

  constructor(@Inject(PRISMA_CLIENT) private prisma: PrismaClient) {}

  async getBosses(userId: string) {
    const [bosses, activeBattles] = await Promise.all([
      this.prisma.boss.findMany({
        where: { isActive: true },
        orderBy: { difficulty: 'asc' },
      }),
      this.prisma.bossBattle.findMany({
        where: { userId, status: 'IN_PROGRESS' },
        include: { boss: true },
      }),
    ]);

    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    const battleMap = new Map(activeBattles.map((b) => [b.bossId, b]));

    return bosses.map((boss) => {
      const battle = battleMap.get(boss.id);
      const isUnlocked = user.level >= boss.unlockLevel;
      const isDefeated = battle?.status === 'VICTORY';
      return {
        ...boss,
        isUnlocked,
        unlockRequirement: `Reach level ${boss.unlockLevel}`,
        battleStatus: battle ? battle.status : isDefeated ? 'DEFEATED' : 'NEW',
        currentBattle: battle || null,
      };
    });
  }

  async getBossDetail(id: string, userId: string) {
    const boss = await this.prisma.boss.findUnique({ where: { id } });
    if (!boss) throw new NotFoundException('Boss not found');

    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    if (user.level < boss.unlockLevel) {
      throw new ForbiddenException(`Reach level ${boss.unlockLevel} to unlock this boss`);
    }

    const battle = await this.prisma.bossBattle.findFirst({
      where: { bossId: id, userId, status: 'IN_PROGRESS' },
    });

    return { ...boss, currentBattle: battle };
  }

  async startBattle(userId: string, bossId: string) {
    const boss = await this.prisma.boss.findUnique({ where: { id: bossId } });
    if (!boss) throw new NotFoundException('Boss not found');
    if (!boss.isActive) throw new BadRequestException('This boss is not available');

    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');
    if (user.level < boss.unlockLevel) {
      throw new BadRequestException(`Reach level ${boss.unlockLevel} to unlock this boss`);
    }

    const existing = await this.prisma.bossBattle.findFirst({
      where: { bossId, userId, status: 'IN_PROGRESS' },
    });
    if (existing) {
      return { battle: existing, boss, isResuming: true };
    }

    const battle = await this.prisma.bossBattle.create({
      data: {
        bossId,
        userId,
        status: 'IN_PROGRESS',
        hpRemaining: boss.hp,
        damage: 0,
      },
    });

    return { battle, boss, isResuming: false };
  }

  async submitBattleResult(userId: string, battleId: string, data: { wpm: number; accuracy: number; damage: number }) {
    const battle = await this.prisma.bossBattle.findUnique({
      where: { id: battleId },
      include: { boss: true },
    });
    if (!battle) throw new NotFoundException('Battle not found');
    if (battle.userId !== userId) throw new ForbiddenException('Not your battle');
    if (battle.status !== 'IN_PROGRESS') throw new BadRequestException('Battle already ended');

    const { wpm, accuracy, damage } = data;
    const boss = battle.boss;
    const hpRemaining = Math.max(0, battle.hpRemaining - damage);
    const isVictory = hpRemaining <= 0;

    let goldEarned = 0;
    let gemsEarned = 0;
    let xpEarned = 0;

    if (isVictory) {
      const wpmBonus = Math.max(0, Math.floor((wpm - boss.minWpm) / 10) * 5);
      const accuracyBonus = accuracy >= boss.minAccuracy ? 10 : 0;
      goldEarned = boss.rewardGold + wpmBonus;
      gemsEarned = boss.rewardGems + (accuracy >= boss.minAccuracy ? 5 : 0);
      xpEarned = boss.rewardXp + wpmBonus + accuracyBonus;
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.bossBattle.update({
        where: { id: battleId },
        data: {
          status: isVictory ? 'VICTORY' : 'IN_PROGRESS',
          damage: { increment: damage },
          hpRemaining,
          wpm,
          accuracy,
          duration: data.duration || 0,
          endedAt: isVictory ? new Date() : null,
          goldEarned,
          gemsEarned,
          xpEarned,
          rewardsClaimed: isVictory,
        },
      });

      if (isVictory) {
        await tx.user.update({
          where: { id: userId },
          data: {
            coins: { increment: goldEarned },
            gems: { increment: gemsEarned },
            xp: { increment: xpEarned },
          },
        });
        await tx.xpTransaction.create({
          data: { userId, amount: xpEarned, source: 'boss_battle', referenceId: bossId, description: `Defeated ${boss.name}` },
        });
        await tx.coinTransaction.create({
          data: { userId, amount: goldEarned, source: 'boss_battle', referenceId: bossId, description: `Reward for defeating ${boss.name}` },
        });
      }
    });

    return {
      battleId,
      status: isVictory ? 'VICTORY' : 'IN_PROGRESS',
      damageDealt: damage,
      hpRemaining,
      isVictory,
      rewards: isVictory ? { gold: goldEarned, gems: gemsEarned, xp: xpEarned } : null,
    };
  }

  async getBattleHistory(userId: string) {
    return this.prisma.bossBattle.findMany({
      where: { userId, status: { not: 'IN_PROGRESS' } },
      include: { boss: true },
      orderBy: { endedAt: 'desc' },
      take: 20,
    });
  }

  async getLeaderboard(bossId: string) {
    const boss = await this.prisma.boss.findUnique({ where: { id: bossId } });
    if (!boss) throw new NotFoundException('Boss not found');

    const battles = await this.prisma.bossBattle.findMany({
      where: { bossId, status: 'VICTORY' },
      orderBy: [{ damage: 'desc' }, { wpm: 'desc' }],
      include: { user: { select: { id: true, username: true, displayName: true, avatarUrl: true } } },
      take: 50,
    });

    return battles.map((b, i) => ({
      rank: i + 1,
      userId: b.user.id,
      username: b.user.username,
      displayName: b.user.displayName,
      avatarUrl: b.user.avatarUrl,
      damage: b.damage,
      wpm: b.wpm,
      accuracy: b.accuracy,
      duration: b.duration,
    }));
  }
}
