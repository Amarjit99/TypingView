import { Injectable, Inject, ConflictException, NotFoundException } from '@nestjs/common';
import { PRISMA_CLIENT } from '../../../common/modules/prisma.module';
import { PrismaClient } from '@typingmaster/database';

@Injectable()
export class SocialAuthService {
  constructor(@Inject(PRISMA_CLIENT) private prisma: PrismaClient) {}

  async linkSocialAccount(userId: string, provider: string, providerId: string, profile: any): Promise<any> {
    const existing = await this.prisma.socialAccount.findUnique({
      where: { provider_providerId: { provider: provider as any, providerId } },
    });

    if (existing && existing.userId !== userId) {
      throw new ConflictException('This social account is already linked to another user');
    }

    if (existing) {
      return this.prisma.socialAccount.update({
        where: { id: existing.id },
        data: {
          email: profile.email || existing.email,
          displayName: profile.displayName || existing.displayName,
          avatarUrl: profile.avatarUrl || existing.avatarUrl,
        },
      });
    }

    return this.prisma.socialAccount.create({
      data: {
        userId,
        provider: provider as any,
        providerId,
        email: profile.email,
        displayName: profile.displayName,
        avatarUrl: profile.avatarUrl,
      },
    });
  }

  async unlinkSocialAccount(userId: string, provider: string): Promise<void> {
    const account = await this.prisma.socialAccount.findFirst({
      where: { userId, provider: provider as any },
    });

    if (!account) {
      throw new NotFoundException(`No linked ${provider} account found`);
    }

    await this.prisma.socialAccount.delete({ where: { id: account.id } });
  }

  async getLinkedAccounts(userId: string): Promise<any[]> {
    return this.prisma.socialAccount.findMany({
      where: { userId },
      select: {
        provider: true,
        providerId: true,
        email: true,
        displayName: true,
        avatarUrl: true,
        createdAt: true,
      },
    });
  }

  async findUserBySocial(provider: string, providerId: string): Promise<any | null> {
    const account = await this.prisma.socialAccount.findFirst({
      where: { provider: provider as any, providerId },
      include: { user: true },
    });

    return account?.user || null;
  }
}
