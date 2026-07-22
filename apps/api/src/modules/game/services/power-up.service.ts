import { Injectable, NotFoundException, Inject, Logger, BadRequestException, ForbiddenException } from '@nestjs/common';
import { PRISMA_CLIENT } from '../../../common/modules/prisma.module';
import { PrismaClient } from '@typingmaster/database';

@Injectable()
export class PowerUpService {
  private readonly logger = new Logger(PowerUpService.name);

  constructor(@Inject(PRISMA_CLIENT) private prisma: PrismaClient) {}

  async getPowerUps() {
    return this.prisma.powerUp.findMany({ orderBy: { name: 'asc' } });
  }

  async getMyPowerUps(userId: string) {
    return this.prisma.userPowerUp.findMany({
      where: { userId },
      include: { powerUp: true },
      orderBy: { acquiredAt: 'desc' },
    });
  }

  async activatePowerUp(userId: string, powerUpId: string) {
    const userPowerUp = await this.prisma.userPowerUp.findUnique({
      where: { userId_powerUpId: { userId, powerUpId } },
      include: { powerUp: true },
    });
    if (!userPowerUp || userPowerUp.quantity < 1) {
      throw new BadRequestException('Power-up not available');
    }
    if (userPowerUp.expiresAt && userPowerUp.expiresAt < new Date()) {
      throw new BadRequestException('Power-up has expired');
    }

    await this.prisma.userPowerUp.update({
      where: { id: userPowerUp.id },
      data: { quantity: { decrement: 1 } },
    });

    const activeEffect = {
      powerUpId,
      name: userPowerUp.powerUp.name,
      type: userPowerUp.powerUp.type,
      duration: userPowerUp.powerUp.duration,
      effectValue: userPowerUp.powerUp.effectValue,
      activatedAt: new Date(),
    };

    return { activated: true, effect: activeEffect };
  }

  async purchasePowerUp(userId: string, powerUpId: string, quantity: number = 1) {
    const powerUp = await this.prisma.powerUp.findUnique({ where: { id: powerUpId } });
    if (!powerUp) throw new NotFoundException('Power-up not found');

    const shopItem = await this.prisma.shopItem.findFirst({
      where: { powerUpId, type: 'POWER_UP' },
    });
    if (!shopItem) throw new NotFoundException('Power-up not available in shop');

    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    const totalGold = shopItem.priceGold * quantity;
    const totalGems = shopItem.priceGems * quantity;

    if (totalGold > 0 && user.gold < totalGold) {
      throw new ForbiddenException('Not enough gold');
    }
    if (totalGems > 0 && user.gems < totalGems) {
      throw new ForbiddenException('Not enough gems');
    }

    await this.prisma.$transaction(async (tx) => {
      if (totalGold > 0) {
        await tx.user.update({ where: { id: userId }, data: { gold: { decrement: totalGold } } });
      }
      if (totalGems > 0) {
        await tx.user.update({ where: { id: userId }, data: { gems: { decrement: totalGems } } });
      }

      const existing = await tx.userPowerUp.findUnique({
        where: { userId_powerUpId: { userId, powerUpId } },
      });
      if (existing) {
        await tx.userPowerUp.update({
          where: { id: existing.id },
          data: { quantity: { increment: quantity } },
        });
      } else {
        await tx.userPowerUp.create({
          data: { userId, powerUpId, quantity },
        });
      }
    });

    return { purchased: true, powerUp, quantity };
  }

  async getActiveEffects(userId: string) {
    const activeSessions = await this.prisma.userPowerUp.findMany({
      where: { userId, quantity: { gt: 0 } },
      include: { powerUp: true },
    });

    return activeSessions
      .filter((up) => !up.expiresAt || up.expiresAt > new Date())
      .map((up) => ({
        powerUpId: up.powerUpId,
        name: up.powerUp.name,
        type: up.powerUp.type,
        duration: up.powerUp.duration,
        effectValue: up.powerUp.effectValue,
        quantity: up.quantity,
        expiresAt: up.expiresAt,
      }));
  }
}
