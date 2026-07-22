import { Injectable, NotFoundException, Inject, Logger, BadRequestException, ForbiddenException } from '@nestjs/common';
import { PRISMA_CLIENT } from '../../../common/modules/prisma.module';
import { PrismaClient } from '@typingmaster/database';

@Injectable()
export class ShopService {
  private readonly logger = new Logger(ShopService.name);

  constructor(@Inject(PRISMA_CLIENT) private prisma: PrismaClient) {}

  async getShopItems(type?: string, rarity?: string) {
    const where: any = {};
    if (type) where.type = type;
    if (rarity) where.rarity = rarity;

    return this.prisma.shopItem.findMany({
      where,
      include: {
        skin: true,
        powerUp: true,
        class: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async purchaseItem(userId: string, itemId: string) {
    const shopItem = await this.prisma.shopItem.findUnique({
      where: { id: itemId },
      include: { skin: true, powerUp: true, class: true },
    });
    if (!shopItem) throw new NotFoundException('Shop item not found');

    if (shopItem.isLimited && shopItem.limitedEndsAt && shopItem.limitedEndsAt < new Date()) {
      throw new BadRequestException('This limited item has expired');
    }

    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    if (shopItem.priceGold > 0 && user.gold < shopItem.priceGold) {
      throw new ForbiddenException('Not enough gold');
    }
    if (shopItem.priceGems > 0 && user.gems < shopItem.priceGems) {
      throw new ForbiddenException('Not enough gems');
    }

    await this.prisma.$transaction(async (tx) => {
      if (shopItem.priceGold > 0) {
        await tx.user.update({ where: { id: userId }, data: { gold: { decrement: shopItem.priceGold } } });
      }
      if (shopItem.priceGems > 0) {
        await tx.user.update({ where: { id: userId }, data: { gems: { decrement: shopItem.priceGems } } });
      }

      switch (shopItem.type) {
        case 'SKIN':
          if (shopItem.skinId) {
            const existing = await tx.userSkin.findUnique({
              where: { userId_skinId: { userId, skinId: shopItem.skinId } },
            });
            if (existing) throw new BadRequestException('Skin already owned');
            await tx.userSkin.create({ data: { userId, skinId: shopItem.skinId } });
          }
          break;
        case 'POWER_UP':
          if (shopItem.powerUpId) {
            const existing = await tx.userPowerUp.findUnique({
              where: { userId_powerUpId: { userId, powerUpId: shopItem.powerUpId } },
            });
            if (existing) {
              await tx.userPowerUp.update({
                where: { id: existing.id },
                data: { quantity: { increment: 1 } },
              });
            } else {
              await tx.userPowerUp.create({ data: { userId, powerUpId: shopItem.powerUpId, quantity: 1 } });
            }
          }
          break;
        case 'CHARACTER_CLASS':
          if (shopItem.classId) {
            const existing = await tx.userCharacterClass.findUnique({
              where: { userId_classId: { userId, classId: shopItem.classId } },
            });
            if (existing) throw new BadRequestException('Class already unlocked');
            await tx.userCharacterClass.create({ data: { userId, classId: shopItem.classId } });
          }
          break;
      }
    });

    return { purchased: true, item: shopItem };
  }

  async getFeaturedItems() {
    return this.prisma.shopItem.findMany({
      where: {
        OR: [
          { isLimited: true, limitedEndsAt: { gt: new Date() } },
        ],
      },
      include: {
        skin: true,
        powerUp: true,
        class: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 10,
    });
  }
}
