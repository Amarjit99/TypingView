import { Injectable, NotFoundException, BadRequestException, Inject } from '@nestjs/common';
import { PRISMA_CLIENT } from '../../common/modules/prisma.module';
import { PrismaClient } from '@typingmaster/database';
import { UserRole } from '@typingmaster/types';

@Injectable()
export class AdminService {
  constructor(@Inject(PRISMA_CLIENT) private prisma: PrismaClient) {}

  async getDashboardStats() {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    const [totalUsers, activeUsers, newUsersToday, totalSessions, totalRevenue, activeSubscriptions, recentSessions] =
      await Promise.all([
        this.prisma.user.count({ where: { deletedAt: null } }),
        this.prisma.user.count({ where: { deletedAt: null, lastLoginAt: { gte: thirtyDaysAgo } } }),
        this.prisma.user.count({ where: { deletedAt: null, createdAt: { gte: todayStart } } }),
        this.prisma.typingResult.count(),
        this.prisma.payment.aggregate({ _sum: { amount: true }, where: { status: 'COMPLETED' } }),
        this.prisma.subscription.count({ where: { status: 'ACTIVE' } }),
        this.prisma.typingResult.count({ where: { completedAt: { gte: thirtyDaysAgo } } }),
      ]);

    return {
      totalUsers,
      activeUsers,
      newUsersToday,
      totalSessions,
      recentSessions,
      totalRevenue: totalRevenue._sum.amount ?? 0,
      activeSubscriptions,
      averageWpm: await this.getAverageWpm(),
      averageAccuracy: await this.getAverageAccuracy(),
    };
  }

  private async getAverageWpm() {
    const result = await this.prisma.typingResult.aggregate({ _avg: { wpm: true } });
    return Math.round(result._avg.wpm ?? 0);
  }

  private async getAverageAccuracy() {
    const result = await this.prisma.typingResult.aggregate({ _avg: { accuracy: true } });
    return Math.round((result._avg.accuracy ?? 0) * 100) / 100;
  }

  async listUsers(page = 1, limit = 20, search?: string, role?: UserRole) {
    const skip = (page - 1) * limit;
    const where: any = { deletedAt: null };
    if (search) {
      where.OR = [
        { email: { contains: search, mode: 'insensitive' } },
        { username: { contains: search, mode: 'insensitive' } },
        { displayName: { contains: search, mode: 'insensitive' } },
      ];
    }
    if (role) where.role = role;

    const [items, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true, email: true, username: true, displayName: true, role: true,
          avatarUrl: true, isEmailVerified: true, xp: true, level: true,
          streak: true, totalLessons: true, averageWpm: true, averageAccuracy: true,
          lastLoginAt: true, createdAt: true,
        },
      }),
      this.prisma.user.count({ where }),
    ]);

    return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async getUserDetail(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true, email: true, username: true, displayName: true, role: true,
        avatarUrl: true, bio: true, isEmailVerified: true, isMfaEnabled: true,
        provider: true, xp: true, coins: true, level: true, streak: true,
        longestStreak: true, totalLessons: true, totalTimeTyped: true,
        averageWpm: true, averageAccuracy: true, bestWpm: true, bestAccuracy: true,
        lastLoginAt: true, createdAt: true, updatedAt: true,
        settings: true, subscription: true,
      },
    });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async updateUserRole(userId: string, role: UserRole) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');
    return this.prisma.user.update({
      where: { id: userId },
      data: { role },
      select: { id: true, email: true, username: true, role: true },
    });
  }

  async banUser(userId: string, reason?: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');
    await this.prisma.user.update({
      where: { id: userId },
      data: { role: UserRole.GUEST, deletedAt: new Date() },
    });
    await this.createAuditLog({ userId, action: 'USER_BANNED', entity: 'User', entityId: userId, newValue: { reason } });
    return { message: 'User banned successfully' };
  }

  async deleteUser(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');
    await this.prisma.user.update({
      where: { id: userId },
      data: { deletedAt: new Date() },
    });
    await this.createAuditLog({ userId, action: 'USER_DELETED', entity: 'User', entityId: userId });
    return { message: 'User deleted successfully' };
  }

  async getSystemSettings(category?: string) {
    const where = category ? { category } : {};
    return this.prisma.systemSetting.findMany({ where, orderBy: { category: 'asc' } });
  }

  async updateSystemSetting(key: string, value: string) {
    const setting = await this.prisma.systemSetting.findUnique({ where: { key } });
    if (!setting) throw new NotFoundException(`Setting '${key}' not found`);
    return this.prisma.systemSetting.update({
      where: { key },
      data: { value },
    });
  }

  async createSystemSetting(key: string, value: string, type: string, category: string) {
    const existing = await this.prisma.systemSetting.findUnique({ where: { key } });
    if (existing) throw new BadRequestException(`Setting '${key}' already exists`);
    return this.prisma.systemSetting.create({ data: { key, value, type, category } });
  }

  async deleteSystemSetting(key: string) {
    const setting = await this.prisma.systemSetting.findUnique({ where: { key } });
    if (!setting) throw new NotFoundException(`Setting '${key}' not found`);
    await this.prisma.systemSetting.delete({ where: { key } });
    return { message: 'Setting deleted' };
  }

  async getFeatureFlags() {
    return this.prisma.featureFlag.findMany({ orderBy: { createdAt: 'desc' } });
  }

  async updateFeatureFlag(flagId: string, enabled: boolean) {
    const flag = await this.prisma.featureFlag.findUnique({ where: { id: flagId } });
    if (!flag) throw new NotFoundException('Feature flag not found');
    return this.prisma.featureFlag.update({
      where: { id: flagId },
      data: { enabled },
    });
  }

  async createFeatureFlag(key: string, name: string, enabled = false) {
    const existing = await this.prisma.featureFlag.findUnique({ where: { key } });
    if (existing) throw new BadRequestException(`Feature flag '${key}' already exists`);
    return this.prisma.featureFlag.create({ data: { key, name, enabled } });
  }

  async deleteFeatureFlag(flagId: string) {
    const flag = await this.prisma.featureFlag.findUnique({ where: { id: flagId } });
    if (!flag) throw new NotFoundException('Feature flag not found');
    await this.prisma.featureFlag.delete({ where: { id: flagId } });
    return { message: 'Feature flag deleted' };
  }

  async getAuditLogs(page = 1, limit = 50, action?: string, entity?: string) {
    const skip = (page - 1) * limit;
    const where: any = {};
    if (action) where.action = action;
    if (entity) where.entity = entity;

    const [items, total] = await Promise.all([
      this.prisma.auditLog.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: { user: { select: { id: true, username: true, displayName: true } } },
      }),
      this.prisma.auditLog.count({ where }),
    ]);

    return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async getContentPages(page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      this.prisma.contentPage.findMany({
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.contentPage.count(),
    ]);
    return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async getContentPage(slug: string) {
    const page = await this.prisma.contentPage.findUnique({ where: { slug } });
    if (!page) throw new NotFoundException('Content page not found');
    return page;
  }

  async createContentPage(data: { slug: string; title: string; content: string; isPublished?: boolean; authorId?: string }) {
    const existing = await this.prisma.contentPage.findUnique({ where: { slug: data.slug } });
    if (existing) throw new BadRequestException(`Page with slug '${data.slug}' already exists`);
    return this.prisma.contentPage.create({ data });
  }

  async updateContentPage(slug: string, data: { title?: string; content?: string; isPublished?: boolean }) {
    const page = await this.prisma.contentPage.findUnique({ where: { slug } });
    if (!page) throw new NotFoundException('Content page not found');
    return this.prisma.contentPage.update({ where: { slug }, data });
  }

  async deleteContentPage(slug: string) {
    const page = await this.prisma.contentPage.findUnique({ where: { slug } });
    if (!page) throw new NotFoundException('Content page not found');
    await this.prisma.contentPage.delete({ where: { slug } });
    return { message: 'Content page deleted' };
  }

  private async createAuditLog(data: { userId?: string; action: string; entity: string; entityId?: string; oldValue?: any; newValue?: any }) {
    return this.prisma.auditLog.create({ data });
  }
}
