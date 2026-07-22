import { Injectable, NotFoundException, Inject, Logger, ForbiddenException } from '@nestjs/common';
import { PRISMA_CLIENT } from '../../../common/modules/prisma.module';
import { PrismaClient } from '@typingmaster/database';

@Injectable()
export class InventoryService {
  private readonly logger = new Logger(InventoryService.name);

  constructor(@Inject(PRISMA_CLIENT) private prisma: PrismaClient) {}

  async getInventory(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { gold: true, gems: true },
    });
    if (!user) throw new NotFoundException('User not found');

    const [powerUps, skins, characters] = await Promise.all([
      this.prisma.userPowerUp.findMany({
        where: { userId },
        include: { powerUp: true },
      }),
      this.prisma.userSkin.findMany({
        where: { userId },
        include: { skin: true },
      }),
      this.prisma.userCharacterClass.findMany({
        where: { userId },
        include: { class: true },
      }),
    ]);

    return {
      gold: user.gold,
      gems: user.gems,
      powerUps: powerUps.map((up) => ({ ...up.powerUp, quantity: up.quantity, expiresAt: up.expiresAt })),
      skins: skins.map((us) => ({ ...us.skin, isEquipped: us.isEquipped })),
      characters: characters.map((uc) => ({ ...uc.class, isActive: uc.isActive })),
    };
  }

  async addGold(userId: string, amount: number) {
    if (amount <= 0) throw new ForbiddenException('Amount must be positive');
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: { gold: { increment: amount } },
    });
    return { gold: user.gold };
  }

  async addGems(userId: string, amount: number) {
    if (amount <= 0) throw new ForbiddenException('Amount must be positive');
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: { gems: { increment: amount } },
    });
    return { gems: user.gems };
  }

  async spendGold(userId: string, amount: number) {
    if (amount <= 0) throw new ForbiddenException('Amount must be positive');
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user || user.gold < amount) throw new ForbiddenException('Not enough gold');
    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: { gold: { decrement: amount } },
    });
    return { gold: updated.gold };
  }

  async spendGems(userId: string, amount: number) {
    if (amount <= 0) throw new ForbiddenException('Amount must be positive');
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user || user.gems < amount) throw new ForbiddenException('Not enough gems');
    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: { gems: { decrement: amount } },
    });
    return { gems: updated.gems };
  }
}
