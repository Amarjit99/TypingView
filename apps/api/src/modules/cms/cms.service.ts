import { Injectable, NotFoundException, ConflictException, Inject } from '@nestjs/common';
import { PRISMA_CLIENT } from '../../common/modules/prisma.module';
import { PrismaClient } from '@typingmaster/database';

@Injectable()
export class CmsService {
  constructor(@Inject(PRISMA_CLIENT) private prisma: PrismaClient) {}

  async createPage(input: { slug: string; title: string; content: string; metadata?: any; isPublished?: boolean; authorId?: string }) {
    const existing = await this.prisma.contentPage.findUnique({ where: { slug: input.slug } });
    if (existing) throw new ConflictException('A page with this slug already exists');

    return this.prisma.contentPage.create({ data: input });
  }

  async getPages(page = 1, limit = 20) {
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

  async getPageBySlug(slug: string) {
    const page = await this.prisma.contentPage.findUnique({ where: { slug } });
    if (!page) throw new NotFoundException('Page not found');
    return page;
  }

  async getPageById(id: string) {
    const page = await this.prisma.contentPage.findUnique({ where: { id } });
    if (!page) throw new NotFoundException('Page not found');
    return page;
  }

  async updatePage(id: string, input: { title?: string; content?: string; metadata?: any; isPublished?: boolean; slug?: string }) {
    const page = await this.prisma.contentPage.findUnique({ where: { id } });
    if (!page) throw new NotFoundException('Page not found');

    if (input.slug && input.slug !== page.slug) {
      const existing = await this.prisma.contentPage.findUnique({ where: { slug: input.slug } });
      if (existing) throw new ConflictException('A page with this slug already exists');
    }

    return this.prisma.contentPage.update({ where: { id }, data: input });
  }

  async deletePage(id: string): Promise<void> {
    const page = await this.prisma.contentPage.findUnique({ where: { id } });
    if (!page) throw new NotFoundException('Page not found');
    await this.prisma.contentPage.delete({ where: { id } });
  }

  async getSystemSettings() {
    const settings = await this.prisma.systemSetting.findMany({
      orderBy: { category: 'asc' },
    });
    const grouped: Record<string, any[]> = {};
    for (const s of settings) {
      if (!grouped[s.category]) grouped[s.category] = [];
      grouped[s.category].push({
        id: s.id,
        key: s.key,
        value: s.type === 'number' ? Number(s.value) : s.type === 'boolean' ? s.value === 'true' : s.value,
        type: s.type,
      });
    }
    return grouped;
  }

  async getSetting(key: string) {
    const setting = await this.prisma.systemSetting.findUnique({ where: { key } });
    if (!setting) throw new NotFoundException(`Setting '${key}' not found`);
    return setting;
  }

  async updateSetting(key: string, value: string) {
    const setting = await this.prisma.systemSetting.findUnique({ where: { key } });
    if (!setting) throw new NotFoundException(`Setting '${key}' not found`);
    return this.prisma.systemSetting.update({ where: { key }, data: { value } });
  }

  async createSetting(input: { key: string; value: string; type?: string; category?: string }) {
    const existing = await this.prisma.systemSetting.findUnique({ where: { key: input.key } });
    if (existing) throw new ConflictException('Setting with this key already exists');
    return this.prisma.systemSetting.create({ data: input });
  }

  async getFeatureFlags() {
    return this.prisma.featureFlag.findMany({ orderBy: { key: 'asc' } });
  }

  async toggleFeatureFlag(key: string, enabled: boolean) {
    const flag = await this.prisma.featureFlag.findUnique({ where: { key } });
    if (!flag) throw new NotFoundException('Feature flag not found');
    return this.prisma.featureFlag.update({ where: { key }, data: { enabled } });
  }
}
