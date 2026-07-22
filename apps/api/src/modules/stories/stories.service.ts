import { Injectable, NotFoundException, ConflictException, Inject } from '@nestjs/common';
import { PRISMA_CLIENT } from '../../common/modules/prisma.module';
import { PrismaClient } from '@typingmaster/database';
import { CreateStoryInput, CreateChapterInput } from '@typingmaster/validation';
import { Story, StoryChapter, StoryProgress } from '@typingmaster/types';

@Injectable()
export class StoriesService {
  constructor(@Inject(PRISMA_CLIENT) private prisma: PrismaClient) {}

  async create(input: CreateStoryInput): Promise<Story> {
    return this.prisma.story.create({
      data: {
        title: input.title,
        description: input.description,
        genre: input.genre,
        coverImageUrl: input.coverImageUrl,
        author: input.author,
        difficulty: input.difficulty,
        tags: input.tags ?? [],
      },
    }) as unknown as Story;
  }

  async findAll(params: { page?: number; limit?: number; genre?: string; difficulty?: string; search?: string }) {
    const page = params.page || 1;
    const limit = params.limit || 20;
    const skip = (page - 1) * limit;

    const where: any = { deletedAt: null, isPublished: true };
    if (params.genre) where.genre = params.genre;
    if (params.difficulty) where.difficulty = params.difficulty;
    if (params.search) {
      where.OR = [
        { title: { contains: params.search, mode: 'insensitive' } },
        { description: { contains: params.search, mode: 'insensitive' } },
      ];
    }

    const [data, total] = await Promise.all([
      this.prisma.story.findMany({ where, skip, take: limit, orderBy: { createdAt: 'desc' } }),
      this.prisma.story.count({ where }),
    ]);

    return {
      data: data as unknown as Story[],
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        hasNext: page * limit < total,
        hasPrev: page > 1,
      },
    };
  }

  async findById(id: string): Promise<Story> {
    const story = await this.prisma.story.findFirst({
      where: { id, deletedAt: null },
      include: {
        chapters: { orderBy: { chapterNumber: 'asc' } },
      },
    });
    if (!story) throw new NotFoundException('Story not found');
    return story as unknown as Story;
  }

  async update(id: string, input: Partial<CreateStoryInput> & { isPublished?: boolean }): Promise<Story> {
    const story = await this.prisma.story.findFirst({ where: { id, deletedAt: null } });
    if (!story) throw new NotFoundException('Story not found');
    return this.prisma.story.update({ where: { id }, data: input }) as unknown as Story;
  }

  async remove(id: string): Promise<void> {
    const story = await this.prisma.story.findFirst({ where: { id, deletedAt: null } });
    if (!story) throw new NotFoundException('Story not found');
    await this.prisma.story.update({ where: { id }, data: { deletedAt: new Date() } });
  }

  async addChapter(storyId: string, input: CreateChapterInput): Promise<StoryChapter> {
    const story = await this.prisma.story.findFirst({ where: { id: storyId, deletedAt: null } });
    if (!story) throw new NotFoundException('Story not found');

    const wordCount = input.content.split(/\s+/).filter(Boolean).length;

    const chapter = await this.prisma.storyChapter.create({
      data: {
        storyId,
        title: input.title,
        content: input.content,
        chapterNumber: input.chapterNumber,
        wordCount,
        xpReward: input.xpReward,
        coinReward: input.coinReward,
        requiredAccuracy: input.requiredAccuracy,
        requiredWpm: input.requiredWpm,
        summary: input.summary,
        characters: input.characters ?? [],
        locations: input.locations ?? [],
      },
    });

    const totalChapters = await this.prisma.storyChapter.count({ where: { storyId } });
    const totalWords = await this.prisma.storyChapter.aggregate({
      where: { storyId },
      _sum: { wordCount: true },
    });

    await this.prisma.story.update({
      where: { id: storyId },
      data: {
        totalChapters,
        totalWords: totalWords._sum.wordCount ?? 0,
      },
    });

    return chapter as unknown as StoryChapter;
  }

  async getChapters(storyId: string): Promise<StoryChapter[]> {
    const story = await this.prisma.story.findFirst({ where: { id: storyId, deletedAt: null } });
    if (!story) throw new NotFoundException('Story not found');
    return this.prisma.storyChapter.findMany({
      where: { storyId },
      orderBy: { chapterNumber: 'asc' },
    }) as unknown as StoryChapter[];
  }

  async getChapter(storyId: string, chapterId: string): Promise<StoryChapter> {
    const chapter = await this.prisma.storyChapter.findFirst({
      where: { id: chapterId, storyId },
    });
    if (!chapter) throw new NotFoundException('Chapter not found');
    return chapter as unknown as StoryChapter;
  }

  async startProgress(userId: string, storyId: string): Promise<StoryProgress> {
    const story = await this.prisma.story.findFirst({ where: { id: storyId, deletedAt: null, isPublished: true } });
    if (!story) throw new NotFoundException('Story not found');

    const existing = await this.prisma.storyProgress.findUnique({
      where: { userId_storyId: { userId, storyId } },
    });
    if (existing) throw new ConflictException('Story progress already exists');

    return this.prisma.storyProgress.create({
      data: { userId, storyId },
      include: { story: true },
    }) as unknown as StoryProgress;
  }

  async getProgress(userId: string, storyId: string): Promise<StoryProgress> {
    const progress = await this.prisma.storyProgress.findUnique({
      where: { userId_storyId: { userId, storyId } },
      include: { story: true },
    });
    if (!progress) throw new NotFoundException('Story progress not found');
    return progress as unknown as StoryProgress;
  }

  async getUserProgress(userId: string) {
    return this.prisma.storyProgress.findMany({
      where: { userId },
      include: { story: true },
      orderBy: { startedAt: 'desc' },
    }) as unknown as StoryProgress[];
  }

  async updateChapterProgress(
    userId: string,
    storyId: string,
    data: { chapterNumber: number; wpm: number; accuracy: number; timeSeconds: number },
  ): Promise<StoryProgress> {
    const progress = await this.prisma.storyProgress.findUnique({
      where: { userId_storyId: { userId, storyId } },
    });
    if (!progress) throw new NotFoundException('Story progress not found');

    const chaptersCompleted = [...(progress.chaptersCompleted as number[])];

    if (!chaptersCompleted.includes(data.chapterNumber)) {
      chaptersCompleted.push(data.chapterNumber);
    }

    const totalChapters = (await this.prisma.story.findUnique({ where: { id: storyId } }))?.totalChapters ?? 0;
    const isCompleted = chaptersCompleted.length >= totalChapters;

    const totalTimeSpent = progress.totalTimeSpent + data.timeSeconds;
    const totalCompleted = chaptersCompleted.length;
    const averageWpm = totalCompleted > 0
      ? Math.round((progress.averageWpm * (totalCompleted - 1) + data.wpm) / totalCompleted)
      : data.wpm;
    const averageAccuracy = totalCompleted > 0
      ? Math.round(((progress.averageAccuracy * (totalCompleted - 1) + data.accuracy) / totalCompleted) * 100) / 100
      : data.accuracy;

    return this.prisma.storyProgress.update({
      where: { userId_storyId: { userId, storyId } },
      data: {
        currentChapter: Math.max(progress.currentChapter, data.chapterNumber + 1),
        chaptersCompleted,
        isCompleted,
        totalTimeSpent,
        averageWpm,
        averageAccuracy,
        completedAt: isCompleted ? new Date() : undefined,
      },
      include: { story: true },
    }) as unknown as StoryProgress;
  }
}
