import { Injectable, NotFoundException, Inject } from '@nestjs/common';
import { PRISMA_CLIENT } from '../../common/modules/prisma.module';
import { PrismaClient } from '@typingmaster/database';
import { NotificationType } from '@typingmaster/types';
import { NotificationGateway } from '../../gateways/notification.gateway';

@Injectable()
export class NotificationsService {
  constructor(
    @Inject(PRISMA_CLIENT) private prisma: PrismaClient,
    private notificationGateway: NotificationGateway,
  ) {}

  async create(userId: string, type: NotificationType, title: string, message: string, data?: Record<string, unknown>) {
    const notification = await this.prisma.notification.create({
      data: { userId, type, title, message, data: data ?? {} },
    });

    this.notificationGateway.notifyUser(userId, notification);

    const unreadCount = await this.prisma.notification.count({
      where: { userId, isRead: false, isArchived: false },
    });
    this.notificationGateway.sendBadgeUpdate(userId, unreadCount);

    return notification;
  }

  async findAll(userId: string, page = 1, limit = 20, unreadOnly = false) {
    const skip = (page - 1) * limit;
    const where: any = { userId, isArchived: false };
    if (unreadOnly) where.isRead = false;

    const [items, total, unreadCount] = await Promise.all([
      this.prisma.notification.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.notification.count({ where: { userId, isArchived: false } }),
      this.prisma.notification.count({ where: { userId, isRead: false, isArchived: false } }),
    ]);

    return { items, total, page, limit, totalPages: Math.ceil(total / limit), unreadCount };
  }

  async markAsRead(notificationId: string, userId: string) {
    const notification = await this.prisma.notification.findFirst({
      where: { id: notificationId, userId },
    });
    if (!notification) throw new NotFoundException('Notification not found');

    const updated = await this.prisma.notification.update({
      where: { id: notificationId },
      data: { isRead: true, readAt: new Date() },
    });

    this.notificationGateway.sendNotificationUpdate(userId, updated);

    const unreadCount = await this.prisma.notification.count({
      where: { userId, isRead: false, isArchived: false },
    });
    this.notificationGateway.sendBadgeUpdate(userId, unreadCount);

    return updated;
  }

  async markAllAsRead(userId: string) {
    await this.prisma.notification.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true, readAt: new Date() },
    });

    const unreadCount = await this.prisma.notification.count({
      where: { userId, isRead: false, isArchived: false },
    });
    this.notificationGateway.sendBadgeUpdate(userId, 0);

    return { message: 'All notifications marked as read' };
  }

  async archive(notificationId: string, userId: string) {
    const notification = await this.prisma.notification.findFirst({
      where: { id: notificationId, userId },
    });
    if (!notification) throw new NotFoundException('Notification not found');

    const updated = await this.prisma.notification.update({
      where: { id: notificationId },
      data: { isArchived: true },
    });

    this.notificationGateway.sendNotificationUpdate(userId, updated);

    const unreadCount = await this.prisma.notification.count({
      where: { userId, isRead: false, isArchived: false },
    });
    this.notificationGateway.sendBadgeUpdate(userId, unreadCount);

    return updated;
  }

  async archiveAll(userId: string) {
    await this.prisma.notification.updateMany({
      where: { userId, isArchived: false },
      data: { isArchived: true },
    });

    this.notificationGateway.sendBadgeUpdate(userId, 0);

    return { message: 'All notifications archived' };
  }

  async getPreferences(userId: string) {
    let prefs = await this.prisma.notificationPreference.findUnique({ where: { userId } });
    if (!prefs) {
      prefs = await this.prisma.notificationPreference.create({ data: { userId } });
    }
    return prefs;
  }

  async updatePreferences(
    userId: string,
    data: { emailNotifications?: boolean; pushNotifications?: boolean; inAppNotifications?: boolean; typePreferences?: any },
  ) {
    return this.prisma.notificationPreference.upsert({
      where: { userId },
      create: { userId, ...data },
      update: data,
    });
  }

  async getUnreadCount(userId: string) {
    const count = await this.prisma.notification.count({
      where: { userId, isRead: false, isArchived: false },
    });
    return { count };
  }
}
