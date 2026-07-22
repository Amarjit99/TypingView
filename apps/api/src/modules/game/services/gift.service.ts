import { Injectable, Inject, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { PRISMA_CLIENT } from '../../../common/modules/prisma.module';
import { PrismaClient } from '@typingmaster/database';

@Injectable()
export class GiftService {
  private readonly logger = new Logger(GiftService.name);

  constructor(@Inject(PRISMA_CLIENT) private prisma: PrismaClient) {}

  async sendGift(
    fromUserId: string,
    toUserId: string,
    type: string,
    refId?: string,
    quantity: number = 1,
    message?: string,
  ) {
    if (fromUserId === toUserId) {
      throw new BadRequestException('Cannot send gift to yourself');
    }

    const friend = await this.prisma.friend.findFirst({
      where: {
        OR: [
          { userId: fromUserId, friendId: toUserId },
          { userId: toUserId, friendId: fromUserId },
        ],
        status: 'ACCEPTED',
      },
    });

    if (!friend) {
      throw new BadRequestException('Users must be friends to send gifts');
    }

    const fromUser = await this.prisma.user.findUnique({
      where: { id: fromUserId },
      select: { coins: true },
    });

    if (type === 'GOLD' || type === 'GEMS') {
      const cost = quantity * (type === 'GOLD' ? 1 : 10);
      if ((fromUser?.coins ?? 0) < cost) {
        throw new BadRequestException(`Not enough coins to send ${type}`);
      }

      await this.prisma.user.update({
        where: { id: fromUserId },
        data: { coins: { decrement: cost } },
      });
    }

    const gift = await this.prisma.giftHistory.create({
      data: {
        fromUserId,
        toUserId,
        type,
        refId,
        quantity,
        message,
        status: 'SENT',
      },
      include: {
        fromUser: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
        toUser: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
      },
    });

    return gift;
  }

  async getGiftHistory(userId: string) {
    const [sent, received] = await Promise.all([
      this.prisma.giftHistory.findMany({
        where: { fromUserId: userId },
        orderBy: { createdAt: 'desc' },
        include: {
          toUser: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
        },
      }),
      this.prisma.giftHistory.findMany({
        where: { toUserId: userId },
        orderBy: { createdAt: 'desc' },
        include: {
          fromUser: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
        },
      }),
    ]);

    return { sent, received };
  }

  async declineGift(userId: string, giftId: string, reason?: string) {
    const gift = await this.prisma.giftHistory.findUnique({ where: { id: giftId } });

    if (!gift) throw new NotFoundException('Gift not found');
    if (gift.toUserId !== userId) throw new BadRequestException('This gift is not for you');
    if (gift.status !== 'SENT') throw new BadRequestException('Gift is no longer pending');

    if (gift.type === 'GOLD' || gift.type === 'GEMS') {
      const returnAmount = gift.quantity * (gift.type === 'GOLD' ? 1 : 10);
      await this.prisma.user.update({
        where: { id: gift.fromUserId },
        data: { coins: { increment: returnAmount } },
      });
    }

    return this.prisma.giftHistory.update({
      where: { id: giftId },
      data: { status: 'DECLINED', declinedReason: reason },
    });
  }
}
