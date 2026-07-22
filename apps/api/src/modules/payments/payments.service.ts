import { Injectable, Inject, Logger, NotFoundException, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PRISMA_CLIENT } from '../../common/modules/prisma.module';
import Stripe from 'stripe';

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);
  private stripe: Stripe;

  constructor(
    @Inject(PRISMA_CLIENT) private prisma: any,
    private configService: ConfigService,
  ) {
    const secretKey = this.configService.get('stripe.secretKey');
    this.stripe = new Stripe(secretKey, {
      apiVersion: '2025-02-24.acacia',
    });
  }

  async getSubscriptionPlans() {
    return this.prisma.subscriptionPlan.findMany({
      where: { isActive: true },
      orderBy: { price: 'asc' },
    });
  }

  async getMySubscription(userId: string) {
    const subscription = await this.prisma.subscription.findUnique({
      where: { userId },
    });
    if (!subscription) throw new NotFoundException('No active subscription found');
    return subscription;
  }

  async getPaymentHistory(userId: string, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      this.prisma.payment.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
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
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.invoice.count({ where: { userId } }),
    ]);
    return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async createCheckoutSession(userId: string, priceId: string, successUrl: string, cancelUrl: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    const session = await this.stripe.checkout.sessions.create({
      customer_email: user.email,
      mode: 'subscription',
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: successUrl,
      cancel_url: cancelUrl,
      metadata: { userId },
    });

    return { url: session.url, sessionId: session.id };
  }

  async handleWebhook(rawBody: Buffer, signature: string) {
    const webhookSecret = this.configService.get('stripe.webhookSecret');

    let event: Stripe.Event;
    try {
      event = this.stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
    } catch (err) {
      this.logger.error(`Webhook signature verification failed: ${(err as Error).message}`);
      throw new Error(`Webhook signature verification failed: ${(err as Error).message}`);
    }

    this.logger.log(`Processing webhook event: ${event.type}`);

    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session;
        await this.handleCheckoutCompleted(session);
        break;
      }
      case 'invoice.paid': {
        const invoice = event.data.object as Stripe.Invoice;
        await this.handleInvoicePaid(invoice);
        break;
      }
      case 'invoice.payment_failed': {
        const invoice = event.data.object as Stripe.Invoice;
        await this.handleInvoiceFailed(invoice);
        break;
      }
      case 'customer.subscription.deleted': {
        const subscription = event.data.object as Stripe.Subscription;
        await this.handleSubscriptionDeleted(subscription);
        break;
      }
      case 'customer.subscription.updated': {
        const subscription = event.data.object as Stripe.Subscription;
        await this.handleSubscriptionUpdated(subscription);
        break;
      }
      default:
        this.logger.warn(`Unhandled event type: ${event.type}`);
    }

    return { received: true };
  }

  private async handleCheckoutCompleted(session: Stripe.Checkout.Session) {
    const userId = session.metadata?.userId;
    if (!userId) return;

    const stripeSubscriptionId = session.subscription as string;
    if (!stripeSubscriptionId) {
      this.logger.warn('Checkout completed but no subscription ID in session');
      return;
    }

    const stripeSub = await this.stripe.subscriptions.retrieve(stripeSubscriptionId);
    const priceId = stripeSub.items.data[0]?.price.id;
    if (!priceId) {
      this.logger.warn('No price ID found on Stripe subscription');
      return;
    }

    const plan = await this.findPlanByPriceId(priceId);
    if (!plan) {
      this.logger.warn(`No plan found for Stripe price ID: ${priceId}`);
      return;
    }

    const subscription = await this.prisma.subscription.upsert({
      where: { userId },
      create: {
        userId,
        planId: plan.id,
        tier: plan.tier,
        status: 'ACTIVE',
        stripeSubscriptionId,
        paymentProvider: 'stripe',
        paymentProviderId: stripeSubscriptionId,
        autoRenew: true,
        currentPeriodStart: new Date(stripeSub.current_period_start * 1000),
        currentPeriodEnd: new Date(stripeSub.current_period_end * 1000),
        trialEndDate: stripeSub.trial_end ? new Date(stripeSub.trial_end * 1000) : null,
        features: plan.features || [],
        startDate: new Date(),
      },
      update: {
        planId: plan.id,
        tier: plan.tier,
        status: 'ACTIVE',
        stripeSubscriptionId,
        paymentProviderId: stripeSubscriptionId,
        autoRenew: true,
        currentPeriodStart: new Date(stripeSub.current_period_start * 1000),
        currentPeriodEnd: new Date(stripeSub.current_period_end * 1000),
        trialEndDate: stripeSub.trial_end ? new Date(stripeSub.trial_end * 1000) : null,
        canceledAt: null,
        cancelAtPeriodEnd: false,
        features: plan.features || [],
        startDate: new Date(),
      },
    });

    await this.prisma.payment.create({
      data: {
        userId,
        subscriptionId: subscription.id,
        amount: session.amount_total ? session.amount_total / 100 : 0,
        currency: session.currency?.toUpperCase() || 'USD',
        status: 'COMPLETED',
        paymentMethod: 'card',
        paymentProvider: 'stripe',
        paymentProviderId: session.payment_intent as string,
        stripeSessionId: session.id,
      },
    });
  }

  private async handleInvoicePaid(invoice: Stripe.Invoice) {
    const stripeSubId = invoice.subscription as string;
    if (!stripeSubId) return;

    const sub = await this.prisma.subscription.findFirst({
      where: { stripeSubscriptionId: stripeSubId },
    });
    if (!sub) {
      this.logger.warn(`No subscription found for Stripe sub ID: ${stripeSubId}`);
      return;
    }

    await this.prisma.payment.create({
      data: {
        userId: sub.userId,
        subscriptionId: sub.id,
        amount: invoice.amount_paid / 100,
        currency: invoice.currency.toUpperCase(),
        status: 'COMPLETED',
        paymentMethod: 'card',
        paymentProvider: 'stripe',
        paymentProviderId: invoice.payment_intent as string,
        stripeSessionId: null,
      },
    });
  }

  private async handleInvoiceFailed(invoice: Stripe.Invoice) {
    const stripeSubId = invoice.subscription as string;
    if (!stripeSubId) return;

    await this.prisma.subscription.updateMany({
      where: { stripeSubscriptionId: stripeSubId },
      data: { status: 'PAST_DUE' },
    });
  }

  private async handleSubscriptionDeleted(subscription: Stripe.Subscription) {
    await this.prisma.subscription.updateMany({
      where: { stripeSubscriptionId: subscription.id },
      data: { status: 'CANCELLED', canceledAt: new Date(), autoRenew: false },
    });
  }

  private async handleSubscriptionUpdated(subscription: Stripe.Subscription) {
    await this.prisma.subscription.updateMany({
      where: { stripeSubscriptionId: subscription.id },
      data: {
        status: subscription.status === 'active' ? 'ACTIVE' : 'PAST_DUE',
        currentPeriodStart: new Date(subscription.current_period_start * 1000),
        currentPeriodEnd: new Date(subscription.current_period_end * 1000),
        cancelAtPeriodEnd: subscription.cancel_at_period_end,
      },
    });
  }

  private async findPlanByPriceId(priceId: string) {
    return this.prisma.subscriptionPlan.findFirst({
      where: { stripePriceId: priceId },
    });
  }

  async listInvoices(userId: string) {
    return this.prisma.payment.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }

  async cancelSubscription(userId: string) {
    const sub = await this.prisma.subscription.findUnique({ where: { userId } });
    if (!sub?.stripeSubscriptionId) throw new BadRequestException('No active subscription found');

    await this.stripe.subscriptions.update(sub.stripeSubscriptionId, {
      cancel_at_period_end: true,
    });

    return this.prisma.subscription.update({
      where: { id: sub.id },
      data: { cancelAtPeriodEnd: true, autoRenew: false },
    });
  }
}
