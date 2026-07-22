import { Injectable, NotFoundException, Inject, Logger, BadRequestException, ForbiddenException } from '@nestjs/common';
import { PRISMA_CLIENT } from '../../../common/modules/prisma.module';
import { PrismaClient } from '@typingmaster/database';

@Injectable()
export class CharacterService {
  private readonly logger = new Logger(CharacterService.name);

  constructor(@Inject(PRISMA_CLIENT) private prisma: PrismaClient) {}

  async getCharacterClasses() {
    return this.prisma.characterClass.findMany({ orderBy: { unlockLevel: 'asc' } });
  }

  async getMyCharacter(userId: string) {
    const active = await this.prisma.userCharacterClass.findFirst({
      where: { userId, isActive: true },
      include: { class: true },
    });
    if (!active) return null;
    return active.class;
  }

  async selectClass(userId: string, classId: string) {
    const userClass = await this.prisma.userCharacterClass.findUnique({
      where: { userId_classId: { userId, classId } },
    });
    if (!userClass) throw new ForbiddenException('Class not unlocked');

    await this.prisma.$transaction(async (tx) => {
      await tx.userCharacterClass.updateMany({
        where: { userId, isActive: true },
        data: { isActive: false },
      });
      await tx.userCharacterClass.update({
        where: { id: userClass.id },
        data: { isActive: true },
      });
    });

    const cls = await this.prisma.characterClass.findUnique({ where: { id: classId } });
    return { selected: true, class: cls };
  }

  async unlockClass(userId: string, classId: string) {
    const cls = await this.prisma.characterClass.findUnique({ where: { id: classId } });
    if (!cls) throw new NotFoundException('Character class not found');

    const existing = await this.prisma.userCharacterClass.findUnique({
      where: { userId_classId: { userId, classId } },
    });
    if (existing) throw new BadRequestException('Class already unlocked');

    await this.prisma.userCharacterClass.create({
      data: { userId, classId, isActive: false },
    });

    return { unlocked: true, class: cls };
  }

  async getSkins(type?: string) {
    const where = type ? { type } : {};
    return this.prisma.skin.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });
  }

  async getMySkins(userId: string) {
    const userSkins = await this.prisma.userSkin.findMany({
      where: { userId },
      include: { skin: true },
      orderBy: { unlockedAt: 'desc' },
    });
    return userSkins.map((us) => ({ ...us.skin, isEquipped: us.isEquipped, unlockedAt: us.unlockedAt }));
  }

  async equipSkin(userId: string, skinId: string) {
    const userSkin = await this.prisma.userSkin.findUnique({
      where: { userId_skinId: { userId, skinId } },
    });
    if (!userSkin) throw new ForbiddenException('Skin not unlocked');

    await this.prisma.$transaction(async (tx) => {
      const skin = await tx.skin.findUnique({ where: { id: skinId } });
      if (!skin) throw new NotFoundException('Skin not found');

      await tx.userSkin.updateMany({
        where: { userId, isEquipped: true, skin: { type: skin.type } },
        data: { isEquipped: false },
      });
      await tx.userSkin.update({
        where: { id: userSkin.id },
        data: { isEquipped: true },
      });
    });

    return { equipped: true, skinId };
  }

  async purchaseSkin(userId: string, skinId: string) {
    const skin = await this.prisma.skin.findUnique({ where: { id: skinId } });
    if (!skin) throw new NotFoundException('Skin not found');

    const shopItem = await this.prisma.shopItem.findFirst({
      where: { skinId, type: 'SKIN' },
    });
    if (!shopItem) throw new NotFoundException('Skin not available in shop');

    const existing = await this.prisma.userSkin.findUnique({
      where: { userId_skinId: { userId, skinId } },
    });
    if (existing) throw new BadRequestException('Skin already owned');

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
      await tx.userSkin.create({ data: { userId, skinId } });
    });

    return { purchased: true, skin };
  }
}
