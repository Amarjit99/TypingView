import { Injectable, NotFoundException, BadRequestException, Inject } from '@nestjs/common';
import { PRISMA_CLIENT } from '../../common/modules/prisma.module';
import { PrismaClient } from '@typingmaster/database';
import { SubscriptionTier } from '@typingmaster/types';

@Injectable()
export class SubscriptionsService {
  constructor(@Inject(PRISMA_CLIENT) private prisma: PrismaClient) {}

  async getPlans() {
    return this.prisma.subscriptionPlan.findMany({
      where: { isActive: true },
      orderBy: { price: 'asc' },
    });
  }

  async getPlan(planId: string) {
    const plan = await this.prisma.subscriptionPlan.findUnique({ where: { id: planId } });
    if (!plan) throw new NotFoundException('Subscription plan not found');
    return plan;
  }

  async findByStripePriceId(priceId: string) {
    return this.prisma.subscriptionPlan.findFirst({
      where: { stripePriceId: priceId },
    });
  }

  async getCurrentSubscription(userId: string) {
    const subscription = await this.prisma.subscription.findUnique({
      where: { userId },
    });
    if (!subscription) {
      return {
        tier: SubscriptionTier.FREE,
        status: 'ACTIVE',
        features: [],
        planId: 'free',
        autoRenew: false,
        startDate: new Date(),
      };
    }
    return subscription;
  }

  async subscribe(userId: string, planId: string, paymentProvider = 'stripe') {
    const plan = await this.prisma.subscriptionPlan.findUnique({ where: { id: planId } });
    if (!plan) throw new NotFoundException('Subscription plan not found');

    const existing = await this.prisma.subscription.findUnique({ where: { userId } });
    if (existing && existing.status === 'ACTIVE') {
      throw new BadRequestException('User already has an active subscription');
    }

    const subscription = await this.prisma.subscription.upsert({
      where: { userId },
      create: {
        userId,
        tier: plan.tier,
        status: 'ACTIVE',
        planId: plan.id,
        paymentProvider,
        features: plan.features as any,
        startDate: new Date(),
        autoRenew: true,
      },
      update: {
        tier: plan.tier,
        status: 'ACTIVE',
        planId: plan.id,
        paymentProvider,
        features: plan.features as any,
        startDate: new Date(),
        autoRenew: true,
        endDate: null,
      },
    });

    return subscription;
  }

  async cancelSubscription(userId: string) {
    const subscription = await this.prisma.subscription.findUnique({ where: { userId } });
    if (!subscription) throw new NotFoundException('No active subscription found');

    return this.prisma.subscription.update({
      where: { userId },
      data: {
        status: 'CANCELLED',
        autoRenew: false,
        endDate: new Date(),
      },
    });
  }

  async upgradeSubscription(userId: string, planId: string) {
    const plan = await this.prisma.subscriptionPlan.findUnique({ where: { id: planId } });
    if (!plan) throw new NotFoundException('Subscription plan not found');

    const subscription = await this.prisma.subscription.findUnique({ where: { userId } });
    if (!subscription) throw new NotFoundException('No active subscription found');

    const tierOrder = [SubscriptionTier.FREE, SubscriptionTier.BASIC, SubscriptionTier.PRO, SubscriptionTier.ENTERPRISE];
    const currentTierIndex = tierOrder.indexOf(subscription.tier);
    const newTierIndex = tierOrder.indexOf(plan.tier);

    if (newTierIndex <= currentTierIndex) {
      throw new BadRequestException('New plan must be a higher tier');
    }

    return this.prisma.subscription.update({
      where: { userId },
      data: {
        tier: plan.tier,
        planId: plan.id,
        features: plan.features as any,
      },
    });
  }

  async getPaymentHistory(userId: string, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      this.prisma.payment.findMany({
        where: { userId },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: { subscription: { select: { tier: true, planId: true } } },
      }),
      this.prisma.payment.count({ where: { userId } }),
    ]);
    return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async getInvoices(userId: string, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      this.prisma.invoice.findMany({
        where: { userId },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.invoice.count({ where: { userId } }),
    ]);
    return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
  }
}
