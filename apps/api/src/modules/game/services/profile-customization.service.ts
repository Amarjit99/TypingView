import { Injectable, NotFoundException, BadRequestException, Inject } from '@nestjs/common';
import { PRISMA_CLIENT } from '../../../common/modules/prisma.module';
import { PrismaClient } from '@typingmaster/database';

@Injectable()
export class ProfileCustomizationService {
  constructor(@Inject(PRISMA_CLIENT) private prisma: PrismaClient) {}

  async getAvailableBanners(userId: string) {
    const [allBanners, userBanners] = await Promise.all([
      this.prisma.profileBanner.findMany({ orderBy: { sortOrder: 'asc' } }),
      this.prisma.userProfileBanner.findMany({ where: { userId }, include: { banner: true } }),
    ]);

    const unlockedMap = new Map(userBanners.map((ub) => [ub.bannerId, ub]));

    return allBanners.map((banner) => {
      const userBanner = unlockedMap.get(banner.id);
      return {
        ...banner,
        unlocked: !!userBanner,
        isEquipped: userBanner?.isEquipped ?? false,
        unlockedAt: userBanner?.unlockedAt ?? null,
      };
    });
  }

  async getAvailableFrames(userId: string) {
    const [allFrames, userFrames] = await Promise.all([
      this.prisma.profileFrame.findMany({ orderBy: { sortOrder: 'asc' } }),
      this.prisma.userProfileFrame.findMany({ where: { userId }, include: { frame: true } }),
    ]);

    const unlockedMap = new Map(userFrames.map((uf) => [uf.frameId, uf]));

    return allFrames.map((frame) => {
      const userFrame = unlockedMap.get(frame.id);
      return {
        ...frame,
        unlocked: !!userFrame,
        isEquipped: userFrame?.isEquipped ?? false,
        unlockedAt: userFrame?.unlockedAt ?? null,
      };
    });
  }

  async getEquippedItems(userId: string) {
    const [banner, frame] = await Promise.all([
      this.prisma.userProfileBanner.findFirst({
        where: { userId, isEquipped: true },
        include: { banner: true },
      }),
      this.prisma.userProfileFrame.findFirst({
        where: { userId, isEquipped: true },
        include: { frame: true },
      }),
    ]);

    return {
      banner: banner?.banner ?? null,
      frame: frame?.frame ?? null,
    };
  }

  async equipBanner(userId: string, bannerId: string) {
    const userBanner = await this.prisma.userProfileBanner.findUnique({
      where: { userId_bannerId: { userId, bannerId } },
    });

    if (!userBanner) {
      throw new BadRequestException('Banner not unlocked');
    }

    await this.prisma.userProfileBanner.updateMany({
      where: { userId, isEquipped: true },
      data: { isEquipped: false },
    });

    await this.prisma.userProfileBanner.update({
      where: { id: userBanner.id },
      data: { isEquipped: true },
    });

    await this.prisma.user.update({
      where: { id: userId },
      data: { equippedBannerId: bannerId },
    });

    return { success: true, bannerId };
  }

  async equipFrame(userId: string, frameId: string) {
    const userFrame = await this.prisma.userProfileFrame.findUnique({
      where: { userId_frameId: { userId, frameId } },
    });

    if (!userFrame) {
      throw new BadRequestException('Frame not unlocked');
    }

    await this.prisma.userProfileFrame.updateMany({
      where: { userId, isEquipped: true },
      data: { isEquipped: false },
    });

    await this.prisma.userProfileFrame.update({
      where: { id: userFrame.id },
      data: { isEquipped: true },
    });

    await this.prisma.user.update({
      where: { id: userId },
      data: { equippedFrameId: frameId },
    });

    return { success: true, frameId };
  }

  async unlockBanner(userId: string, bannerId: string) {
    const banner = await this.prisma.profileBanner.findUnique({ where: { id: bannerId } });
    if (!banner) throw new NotFoundException('Banner not found');

    const existing = await this.prisma.userProfileBanner.findUnique({
      where: { userId_bannerId: { userId, bannerId } },
    });

    if (existing) return existing;

    return this.prisma.userProfileBanner.create({
      data: { userId, bannerId },
    });
  }

  async unlockFrame(userId: string, frameId: string) {
    const frame = await this.prisma.profileFrame.findUnique({ where: { id: frameId } });
    if (!frame) throw new NotFoundException('Frame not found');

    const existing = await this.prisma.userProfileFrame.findUnique({
      where: { userId_frameId: { userId, frameId } },
    });

    if (existing) return existing;

    return this.prisma.userProfileFrame.create({
      data: { userId, frameId },
    });
  }
}
