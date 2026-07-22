import { Injectable, Inject } from '@nestjs/common';
import { PRISMA_CLIENT } from '../../common/modules/prisma.module';
import { PrismaClient } from '@typingmaster/database';

@Injectable()
export class ContentService {
  constructor(@Inject(PRISMA_CLIENT) private prisma: PrismaClient) {}

  async getFeaturedLessons(limit = 10) {
    return this.prisma.lesson.findMany({
      where: { isPublished: true, deletedAt: null },
      orderBy: { createdAt: 'desc' },
      take: limit,
      select: {
        id: true, title: true, description: true, type: true, difficulty: true,
        wordCount: true, estimatedDuration: true, xpReward: true, coinReward: true, tags: true,
      },
    });
  }

  async getFeaturedStories(limit = 10) {
    return this.prisma.story.findMany({
      where: { isPublished: true, deletedAt: null },
      orderBy: { rating: 'desc' },
      take: limit,
      select: {
        id: true, title: true, description: true, genre: true, difficulty: true,
        coverImageUrl: true, author: true, totalChapters: true, rating: true, tags: true,
      },
    });
  }

  async getFeaturedCourses(limit = 10) {
    return this.prisma.course.findMany({
      where: { isPublished: true, deletedAt: null },
      orderBy: { order: 'asc' },
      take: limit,
      select: {
        id: true, title: true, description: true, difficulty: true, category: true,
        thumbnailUrl: true, totalLessons: true, estimatedHours: true, tags: true,
      },
    });
  }

  async getHomePage() {
    const [featuredLessons, featuredStories, featuredCourses] = await Promise.all([
      this.getFeaturedLessons(6),
      this.getFeaturedStories(4),
      this.getFeaturedCourses(4),
    ]);

    return {
      featuredLessons,
      featuredStories,
      featuredCourses,
    };
  }

  async getTrendingLessons(page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      this.prisma.lesson.findMany({
        where: { isPublished: true, deletedAt: null },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        select: {
          id: true, title: true, description: true, type: true, difficulty: true,
          wordCount: true, estimatedDuration: true, xpReward: true, coinReward: true, tags: true,
        },
      }),
      this.prisma.lesson.count({ where: { isPublished: true, deletedAt: null } }),
    ]);
    return {
      data: items,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit), hasNext: page * limit < total, hasPrev: page > 1 },
    };
  }

  async getLessonsByType(type: string, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      this.prisma.lesson.findMany({
        where: { isPublished: true, deletedAt: null, type: type as any },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        select: {
          id: true, title: true, description: true, type: true, difficulty: true,
          wordCount: true, estimatedDuration: true, xpReward: true, coinReward: true, tags: true,
        },
      }),
      this.prisma.lesson.count({ where: { isPublished: true, deletedAt: null, type: type as any } }),
    ]);
    return {
      data: items,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit), hasNext: page * limit < total, hasPrev: page > 1 },
    };
  }

  async getLessonsByDifficulty(difficulty: string, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      this.prisma.lesson.findMany({
        where: { isPublished: true, deletedAt: null, difficulty: difficulty as any },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        select: {
          id: true, title: true, description: true, type: true, difficulty: true,
          wordCount: true, estimatedDuration: true, xpReward: true, coinReward: true, tags: true,
        },
      }),
      this.prisma.lesson.count({ where: { isPublished: true, deletedAt: null, difficulty: difficulty as any } }),
    ]);
    return {
      data: items,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit), hasNext: page * limit < total, hasPrev: page > 1 },
    };
  }

  async getStoriesByGenre(genre: string, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      this.prisma.story.findMany({
        where: { isPublished: true, deletedAt: null, genre },
        orderBy: { rating: 'desc' },
        skip,
        take: limit,
        select: {
          id: true, title: true, description: true, genre: true, difficulty: true,
          coverImageUrl: true, author: true, totalChapters: true, rating: true, tags: true,
        },
      }),
      this.prisma.story.count({ where: { isPublished: true, deletedAt: null, genre } }),
    ]);
    return {
      data: items,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit), hasNext: page * limit < total, hasPrev: page > 1 },
    };
  }

  async getCoursesByCategory(category: string, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      this.prisma.course.findMany({
        where: { isPublished: true, deletedAt: null, category },
        orderBy: { order: 'asc' },
        skip,
        take: limit,
        select: {
          id: true, title: true, description: true, difficulty: true, category: true,
          thumbnailUrl: true, totalLessons: true, estimatedHours: true, tags: true,
        },
      }),
      this.prisma.course.count({ where: { isPublished: true, deletedAt: null, category } }),
    ]);
    return {
      data: items,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit), hasNext: page * limit < total, hasPrev: page > 1 },
    };
  }
}
