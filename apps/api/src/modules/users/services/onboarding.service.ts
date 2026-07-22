import { Injectable, Inject } from '@nestjs/common';
import { PRISMA_CLIENT } from '../../../common/modules/prisma.module';

@Injectable()
export class OnboardingService {
  constructor(@Inject(PRISMA_CLIENT) private prisma: any) {}

  async getStatus(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { onboardingComplete: true, onboardingStep: true },
    });

    if (user.onboardingComplete) return { complete: true, step: -1 };

    return { complete: false, step: user.onboardingStep };
  }

  async updateStep(userId: string, step: number) {
    return this.prisma.user.update({
      where: { id: userId },
      data: { onboardingStep: step },
    });
  }

  async complete(userId: string) {
    await this.prisma.user.update({
      where: { id: userId },
      data: {
        onboardingComplete: true,
        onboardingStep: -1,
        coins: { increment: 100 },
        totalXp: { increment: 200 },
      },
    });

    const slowMo = await this.prisma.powerUp.findFirst({
      where: { name: { contains: 'Slow Motion', mode: 'insensitive' } },
    });

    if (slowMo) {
      await this.prisma.userPowerUp.upsert({
        where: { userId_powerUpId: { userId, powerUpId: slowMo.id } },
        update: { quantity: { increment: 3 } },
        create: { userId, powerUpId: slowMo.id, quantity: 3 },
      });
    }

    return { rewards: { coins: 100, xp: 200, powerUp: slowMo ? 'Slow Motion x3' : null } };
  }

  async skip(userId: string) {
    return this.prisma.user.update({
      where: { id: userId },
      data: { onboardingComplete: true, onboardingStep: -1 },
    });
  }
}
