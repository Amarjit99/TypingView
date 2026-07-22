import { Injectable, Inject, NotFoundException, ConflictException, ForbiddenException, Logger, BadRequestException } from '@nestjs/common';
import { PRISMA_CLIENT } from '../../../common/modules/prisma.module';
import { PrismaClient } from '@typingmaster/database';

interface CreateStoryDto {
  title: string;
  description: string;
  genre?: string;
  difficulty?: string;
  content: string;
  tags?: string[];
  wpmGoal?: number;
  accuracyGoal?: number;
}

interface UpdateStoryDto {
  title?: string;
  description?: string;
  genre?: string;
  difficulty?: string;
  content?: string;
  tags?: string[];
  wpmGoal?: number;
  accuracyGoal?: number;
}

interface PublishedFilters {
  genre?: string;
  difficulty?: string;
  sort?: 'newest' | 'popular' | 'top_rated';
  page?: number;
  limit?: number;
  search?: string;
}

@Injectable()
export class StoryCreatorService {
  private readonly logger = new Logger(StoryCreatorService.name);

  constructor(@Inject(PRISMA_CLIENT) private prisma: PrismaClient) {}

  async createStory(userId: string, data: CreateStoryDto) {
    const wordCount = data.content.split(/\s+/).filter(Boolean).length;

    const story = await this.prisma.userStory.create({
      data: {
        userId,
        title: data.title,
        description: data.description,
        genre: data.genre || 'FANTASY',
        difficulty: data.difficulty || 'NORMAL',
        content: data.content,
        wordCount,
        wpmGoal: data.wpmGoal || 40,
        accuracyGoal: data.accuracyGoal || 90,
        tags: data.tags || [],
      },
      include: {
        author: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
      },
    });

    return story;
  }

  async updateStory(userId: string, storyId: string, data: UpdateStoryDto) {
    const story = await this.prisma.userStory.findUnique({ where: { id: storyId } });
    if (!story) throw new NotFoundException('Story not found');
    if (story.userId !== userId) throw new ForbiddenException('You can only edit your own stories');

    const updateData: any = {};
    if (data.title !== undefined) updateData.title = data.title;
    if (data.description !== undefined) updateData.description = data.description;
    if (data.genre !== undefined) updateData.genre = data.genre;
    if (data.difficulty !== undefined) updateData.difficulty = data.difficulty;
    if (data.content !== undefined) {
      updateData.content = data.content;
      updateData.wordCount = data.content.split(/\s+/).filter(Boolean).length;
    }
    if (data.tags !== undefined) updateData.tags = data.tags;
    if (data.wpmGoal !== undefined) updateData.wpmGoal = data.wpmGoal;
    if (data.accuracyGoal !== undefined) updateData.accuracyGoal = data.accuracyGoal;

    return this.prisma.userStory.update({
      where: { id: storyId },
      data: updateData,
      include: {
        author: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
      },
    });
  }

  async deleteStory(userId: string, storyId: string) {
    const story = await this.prisma.userStory.findUnique({ where: { id: storyId } });
    if (!story) throw new NotFoundException('Story not found');
    if (story.userId !== userId) throw new ForbiddenException('You can only delete your own stories');

    await this.prisma.userStory.delete({ where: { id: storyId } });
    return { message: 'Story deleted successfully' };
  }

  async getMyStories(userId: string) {
    return this.prisma.userStory.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
      include: {
        _count: { select: { likesRelation: true, ratings: true } },
      },
    });
  }

  async publishStory(userId: string, storyId: string) {
    const story = await this.prisma.userStory.findUnique({ where: { id: storyId } });
    if (!story) throw new NotFoundException('Story not found');
    if (story.userId !== userId) throw new ForbiddenException('You can only publish your own stories');
    if (story.status === 'PUBLISHED') throw new ConflictException('Story is already published');

    return this.prisma.userStory.update({
      where: { id: storyId },
      data: { status: 'PUBLISHED', publishedAt: new Date() },
    });
  }

  async getPublishedStories(filters: PublishedFilters) {
    const { genre, difficulty, sort = 'newest', page = 1, limit = 12, search } = filters;
    const where: any = { status: 'PUBLISHED' };

    if (genre) where.genre = genre;
    if (difficulty) where.difficulty = difficulty;
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }

    let orderBy: any;
    switch (sort) {
      case 'popular':
        orderBy = { plays: 'desc' };
        break;
      case 'top_rated':
        orderBy = { rating: 'desc' };
        break;
      case 'newest':
      default:
        orderBy = { publishedAt: 'desc' };
        break;
    }

    const skip = (page - 1) * limit;

    const [stories, total] = await Promise.all([
      this.prisma.userStory.findMany({
        where,
        orderBy,
        skip,
        take: limit,
        include: {
          author: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
          _count: { select: { likesRelation: true, ratings: true } },
        },
      }),
      this.prisma.userStory.count({ where }),
    ]);

    return {
      stories,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async getStoryDetail(storyId: string) {
    const story = await this.prisma.userStory.findUnique({
      where: { id: storyId },
      include: {
        author: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
        _count: { select: { likesRelation: true, ratings: true } },
        ratings: { select: { rating: true, userId: true } },
      },
    });

    if (!story) throw new NotFoundException('Story not found');

    return story;
  }

  async likeStory(userId: string, storyId: string) {
    const story = await this.prisma.userStory.findUnique({ where: { id: storyId } });
    if (!story) throw new NotFoundException('Story not found');

    const existing = await this.prisma.userStoryLike.findUnique({
      where: { storyId_userId: { storyId, userId } },
    });

    if (existing) {
      await this.prisma.userStoryLike.delete({ where: { id: existing.id } });
      await this.prisma.userStory.update({
        where: { id: storyId },
        data: { likes: { decrement: 1 } },
      });
      return { liked: false, likes: Math.max(0, story.likes - 1) };
    }

    await this.prisma.userStoryLike.create({ data: { storyId, userId } });
    await this.prisma.userStory.update({
      where: { id: storyId },
      data: { likes: { increment: 1 } },
    });
    return { liked: true, likes: story.likes + 1 };
  }

  async rateStory(userId: string, storyId: string, rating: number) {
    if (rating < 1 || rating > 5) throw new BadRequestException('Rating must be between 1 and 5');

    const story = await this.prisma.userStory.findUnique({ where: { id: storyId } });
    if (!story) throw new NotFoundException('Story not found');

    await this.prisma.userStoryRating.upsert({
      where: { storyId_userId: { storyId, userId } },
      create: { storyId, userId, rating },
      update: { rating },
    });

    const aggregate = await this.prisma.userStoryRating.aggregate({
      where: { storyId },
      _avg: { rating: true },
    });

    const newRating = aggregate._avg.rating
      ? Math.round(aggregate._avg.rating * 10) / 10
      : rating;

    await this.prisma.userStory.update({
      where: { id: storyId },
      data: { rating: newRating },
    });

    return { rating: newRating };
  }

  async addComment(userId: string, storyId: string, content: string) {
    if (!content.trim()) throw new BadRequestException('Comment cannot be empty');

    const story = await this.prisma.userStory.findUnique({ where: { id: storyId } });
    if (!story) throw new NotFoundException('Story not found');

    const comment = await this.prisma.userStoryComment.create({
      data: { storyId, userId, content },
      include: {
        story: { select: { id: true } },
      },
    });

    return comment;
  }

  async incrementPlays(storyId: string) {
    const story = await this.prisma.userStory.findUnique({ where: { id: storyId } });
    if (!story) throw new NotFoundException('Story not found');

    await this.prisma.userStory.update({
      where: { id: storyId },
      data: { plays: { increment: 1 } },
    });

    return { plays: story.plays + 1 };
  }
}
