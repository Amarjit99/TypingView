import { Injectable, NotFoundException, Inject } from '@nestjs/common';
import { PRISMA_CLIENT } from '../../common/modules/prisma.module';
import { PrismaClient } from '@typingmaster/database';
import { CreateLessonInput } from '@typingmaster/validation';
import { Lesson, LessonProgress, LessonAttempt, LessonFilters } from '@typingmaster/types';

@Injectable()
export class LessonsService {
  constructor(@Inject(PRISMA_CLIENT) private prisma: PrismaClient) {}

  async create(input: CreateLessonInput): Promise<Lesson> {
    const wordCount = input.content.split(/\s+/).filter(Boolean).length;
    const charCount = input.content.length;
    return this.prisma.lesson.create({
      data: {
        title: input.title,
        description: input.description,
        type: input.type,
        difficulty: input.difficulty,
        content: input.content,
        wordCount,
        charCount,
        estimatedDuration: input.estimatedDuration ?? 60,
        xpReward: input.xpReward,
        coinReward: input.coinReward,
        focusKeys: input.focusKeys ?? [],
        focusFingers: input.focusFingers ?? [],
        tags: input.tags ?? [],
        language: input.language,
        source: input.source,
      },
    }) as unknown as Lesson;
  }

  async findAll(params: {
    page?: number;
    limit?: number;
    type?: string;
    difficulty?: string;
    search?: string;
    tag?: string;
    focusKey?: string;
  }) {
    const page = params.page || 1;
    const limit = params.limit || 20;
    const skip = (page - 1) * limit;

    const where: any = { deletedAt: null, isPublished: true };
    if (params.type) where.type = params.type;
    if (params.difficulty) where.difficulty = params.difficulty;
    if (params.tag) where.tags = { has: params.tag };
    if (params.focusKey) where.focusKeys = { has: params.focusKey };
    if (params.search) {
      where.OR = [
        { title: { contains: params.search, mode: 'insensitive' } },
        { description: { contains: params.search, mode: 'insensitive' } },
      ];
    }

    const [data, total] = await Promise.all([
      this.prisma.lesson.findMany({ where, skip, take: limit, orderBy: { order: 'asc' } }),
      this.prisma.lesson.count({ where }),
    ]);

    return {
      data: data as unknown as Lesson[],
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

  async findById(id: string): Promise<Lesson> {
    const lesson = await this.prisma.lesson.findFirst({ where: { id, deletedAt: null } });
    if (!lesson) throw new NotFoundException('Lesson not found');
    return lesson as unknown as Lesson;
  }

  async update(id: string, input: Partial<CreateLessonInput> & { isPublished?: boolean; order?: number }): Promise<Lesson> {
    const lesson = await this.prisma.lesson.findFirst({ where: { id, deletedAt: null } });
    if (!lesson) throw new NotFoundException('Lesson not found');

    const data: any = { ...input };
    if (input.content) {
      data.wordCount = input.content.split(/\s+/).filter(Boolean).length;
      data.charCount = input.content.length;
    }

    return this.prisma.lesson.update({ where: { id }, data }) as unknown as Lesson;
  }

  async remove(id: string): Promise<void> {
    const lesson = await this.prisma.lesson.findFirst({ where: { id, deletedAt: null } });
    if (!lesson) throw new NotFoundException('Lesson not found');
    await this.prisma.lesson.update({ where: { id }, data: { deletedAt: new Date() } });
  }

  async getProgress(userId: string, lessonId: string): Promise<LessonProgress> {
    const lesson = await this.prisma.lesson.findFirst({ where: { id: lessonId, deletedAt: null } });
    if (!lesson) throw new NotFoundException('Lesson not found');

    let progress = await this.prisma.lessonProgress.findUnique({
      where: { userId_lessonId: { userId, lessonId } },
      include: { lesson: true },
    });

    if (!progress) {
      progress = await this.prisma.lessonProgress.create({
        data: { userId, lessonId },
        include: { lesson: true },
      });
    }

    return progress as unknown as LessonProgress;
  }

  async getUserProgress(userId: string) {
    return this.prisma.lessonProgress.findMany({
      where: { userId },
      include: { lesson: true },
      orderBy: { lastAttemptAt: { sort: 'desc', nulls: 'last' } },
    }) as unknown as LessonProgress[];
  }

  async recordAttempt(
    userId: string,
    lessonId: string,
    data: { wpm: number; accuracy: number; timeSeconds: number; errors: number },
  ): Promise<{ attempt: LessonAttempt; progress: LessonProgress; xpEarned: number; coinsEarned: number }> {
    const lesson = await this.prisma.lesson.findFirst({ where: { id: lessonId, deletedAt: null } });
    if (!lesson) throw new NotFoundException('Lesson not found');

    const xpEarned = data.accuracy >= 80 ? lesson.xpReward : Math.round(lesson.xpReward * (data.accuracy / 100));
    const coinsEarned = data.accuracy >= 80 ? lesson.coinReward : Math.round(lesson.coinReward * (data.accuracy / 100));

    const [attempt] = await Promise.all([
      this.prisma.lessonAttempt.create({
        data: {
          userId,
          lessonId,
          wpm: data.wpm,
          accuracy: data.accuracy,
          timeSeconds: data.timeSeconds,
          errors: data.errors,
          xpEarned,
          coinsEarned,
        },
      }),
      this.prisma.lessonProgress.upsert({
        where: { userId_lessonId: { userId, lessonId } },
        create: {
          userId,
          lessonId,
          isCompleted: data.accuracy >= 80,
          bestWpm: data.wpm,
          bestAccuracy: data.accuracy,
          attempts: 1,
          totalTimeSpent: data.timeSeconds,
          lastAttemptAt: new Date(),
          completedAt: data.accuracy >= 80 ? new Date() : undefined,
        },
        update: {
          attempts: { increment: 1 },
          totalTimeSpent: { increment: data.timeSeconds },
          lastAttemptAt: new Date(),
          ...(data.wpm > 0 ? { bestWpm: Math.max(data.wpm, this.prisma.lessonProgress.fields.bestWpm) } : {}),
          ...(data.accuracy > 0 ? { bestAccuracy: Math.max(data.accuracy, this.prisma.lessonProgress.fields.bestAccuracy) } : {}),
        },
      }),
    ]);

    return {
      attempt: attempt as unknown as LessonAttempt,
      progress: null as unknown as LessonProgress,
      xpEarned,
      coinsEarned,
    };
  }

  async getNextLesson(userId: string, currentLessonId: string): Promise<Lesson | null> {
    const current = await this.prisma.lesson.findFirst({ where: { id: currentLessonId, deletedAt: null } });
    if (!current) throw new NotFoundException('Current lesson not found');

    const next = await this.prisma.lesson.findFirst({
      where: {
        deletedAt: null,
        isPublished: true,
        ...(current.order !== null && current.order !== undefined
          ? { order: { gt: current.order } }
          : { createdAt: { gt: current.createdAt } }),
      },
      orderBy: current.order !== null ? { order: 'asc' } : { createdAt: 'asc' },
    });

    return next as unknown as Lesson | null;
  }
}
