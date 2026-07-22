import { Injectable, Inject, BadRequestException, NotFoundException } from '@nestjs/common';
import { PRISMA_CLIENT } from '../../../common/modules/prisma.module';

@Injectable()
export class TradeService {
  constructor(@Inject(PRISMA_CLIENT) private prisma: any) {}

  async createOffer(fromUserId: string, toUserId: string, offer: any, request: any, message?: string) {
    if (fromUserId === toUserId) throw new BadRequestException('Cannot trade with yourself');

    if (offer.gold > 0) {
      const sender = await this.prisma.user.findUnique({ where: { id: fromUserId } });
      if (sender.gold < offer.gold) throw new BadRequestException('Not enough gold');
    }
    if (offer.gems > 0) {
      const sender = await this.prisma.user.findUnique({ where: { id: fromUserId } });
      if (sender.gems < offer.gems) throw new BadRequestException('Not enough gems');
    }
    if (offer.powerUpId) {
      const pu = await this.prisma.userPowerUp.findUnique({
        where: { userId_powerUpId: { userId: fromUserId, powerUpId: offer.powerUpId } },
      });
      if (!pu || pu.quantity < (offer.powerUpQty || 1)) throw new BadRequestException('Not enough power-ups');
    }
    if (offer.skinId) {
      const skin = await this.prisma.userSkin.findUnique({
        where: { userId_skinId: { userId: fromUserId, skinId: offer.skinId } },
      });
      if (!skin) throw new BadRequestException('Skin not owned');
    }

    return this.prisma.tradeOffer.create({
      data: {
        fromUserId,
        toUserId,
        message,
        offerGold: offer.gold || 0,
        offerGems: offer.gems || 0,
        offerPowerUpId: offer.powerUpId,
        offerPowerUpQty: offer.powerUpQty || 1,
        offerSkinId: offer.skinId,
        requestGold: request.gold || 0,
        requestGems: request.gems || 0,
        requestPowerUpId: request.powerUpId,
        requestPowerUpQty: request.powerUpQty || 1,
        requestSkinId: request.skinId,
      },
    });
  }

  async acceptOffer(userId: string, offerId: string) {
    const offer = await this.prisma.tradeOffer.findUnique({ where: { id: offerId } });
    if (!offer) throw new NotFoundException('Offer not found');
    if (offer.status !== 'PENDING') throw new BadRequestException('Offer is no longer pending');
    if (offer.toUserId !== userId) throw new BadRequestException('Not your offer to accept');

    return this.prisma.$transaction(async (tx: any) => {
      if (offer.offerGold > 0) {
        await tx.user.update({ where: { id: offer.fromUserId }, data: { gold: { decrement: offer.offerGold } } });
        await tx.user.update({ where: { id: offer.toUserId }, data: { gold: { increment: offer.offerGold } } });
      }
      if (offer.offerGems > 0) {
        await tx.user.update({ where: { id: offer.fromUserId }, data: { gems: { decrement: offer.offerGems } } });
        await tx.user.update({ where: { id: offer.toUserId }, data: { gems: { increment: offer.offerGems } } });
      }
      if (offer.requestGold > 0) {
        await tx.user.update({ where: { id: offer.toUserId }, data: { gold: { decrement: offer.requestGold } } });
        await tx.user.update({ where: { id: offer.fromUserId }, data: { gold: { increment: offer.requestGold } } });
      }
      if (offer.requestGems > 0) {
        await tx.user.update({ where: { id: offer.toUserId }, data: { gems: { decrement: offer.requestGems } } });
        await tx.user.update({ where: { id: offer.fromUserId }, data: { gems: { increment: offer.requestGems } } });
      }

      if (offer.offerPowerUpId) {
        await tx.userPowerUp.update({
          where: { userId_powerUpId: { userId: offer.fromUserId, powerUpId: offer.offerPowerUpId } },
          data: { quantity: { decrement: offer.offerPowerUpQty } },
        });
        await tx.userPowerUp.upsert({
          where: { userId_powerUpId: { userId: offer.toUserId, powerUpId: offer.offerPowerUpId } },
          update: { quantity: { increment: offer.offerPowerUpQty } },
          create: { userId: offer.toUserId, powerUpId: offer.offerPowerUpId, quantity: offer.offerPowerUpQty },
        });
      }

      if (offer.requestPowerUpId) {
        await tx.userPowerUp.update({
          where: { userId_powerUpId: { userId: offer.toUserId, powerUpId: offer.requestPowerUpId } },
          data: { quantity: { decrement: offer.requestPowerUpQty } },
        });
        await tx.userPowerUp.upsert({
          where: { userId_powerUpId: { userId: offer.fromUserId, powerUpId: offer.requestPowerUpId } },
          update: { quantity: { increment: offer.requestPowerUpQty } },
          create: { userId: offer.fromUserId, powerUpId: offer.requestPowerUpId, quantity: offer.requestPowerUpQty },
        });
      }

      return tx.tradeOffer.update({
        where: { id: offerId },
        data: { status: 'ACCEPTED' },
      });
    });
  }

  async declineOffer(userId: string, offerId: string) {
    const offer = await this.prisma.tradeOffer.findUnique({ where: { id: offerId } });
    if (!offer) throw new NotFoundException('Offer not found');
    if (offer.toUserId !== userId) throw new BadRequestException('Not your offer');

    return this.prisma.tradeOffer.update({
      where: { id: offerId },
      data: { status: 'DECLINED' },
    });
  }

  async getMyOffers(userId: string) {
    const sent = await this.prisma.tradeOffer.findMany({
      where: { fromUserId: userId },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });
    const received = await this.prisma.tradeOffer.findMany({
      where: { toUserId: userId, status: 'PENDING' },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });
    const history = await this.prisma.tradeOffer.findMany({
      where: {
        OR: [{ fromUserId: userId }, { toUserId: userId }],
        status: { in: ['ACCEPTED', 'DECLINED', 'CANCELLED'] },
      },
      orderBy: { updatedAt: 'desc' },
      take: 20,
    });
    return { sent, received, history };
  }

  async cancelOffer(userId: string, offerId: string) {
    const offer = await this.prisma.tradeOffer.findUnique({ where: { id: offerId } });
    if (!offer) throw new NotFoundException('Offer not found');
    if (offer.fromUserId !== userId) throw new BadRequestException('Not your offer');
    if (offer.status !== 'PENDING') throw new BadRequestException('Offer is no longer pending');

    return this.prisma.tradeOffer.update({
      where: { id: offerId },
      data: { status: 'CANCELLED' },
    });
  }
}