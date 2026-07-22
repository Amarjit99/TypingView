import { Injectable, Inject, NotFoundException, Logger, ConflictException } from '@nestjs/common';
import { PRISMA_CLIENT } from '../../../common/modules/prisma.module';
import { PrismaClient } from '@typingmaster/database';

@Injectable()
export class StoryAdventureService {
  private readonly logger = new Logger(StoryAdventureService.name);

  constructor(@Inject(PRISMA_CLIENT) private prisma: PrismaClient) {}

  async getAdventureMap(userId: string) {
    const stories = await this.prisma.story.findMany({
      where: { deletedAt: null, isPublished: true },
      orderBy: { level: 'asc' },
      include: { chapters: { orderBy: { chapterNumber: 'asc' }, select: { id: true, title: true, chapterNumber: true } } },
    });

    const userProgress = await this.prisma.storyProgress.findMany({
      where: { userId },
    });

    return stories.map((story: any, index: number) => {
      const progress = userProgress.find((p: any) => p.storyId === story.id);
      const prevProgress = index > 0 ? userProgress.find((p: any) => p.storyId === stories[index - 1]?.id) : null;
      const isUnlocked = index === 0 || prevProgress?.isCompleted || false;

      return {
        id: story.id,
        title: story.title,
        description: story.description,
        level: story.level,
        difficulty: story.difficulty,
        genre: story.genre,
        coverImageUrl: story.coverImageUrl,
        totalChapters: story.totalChapters || story.chapters?.length || 0,
        chapters: story.chapters,
        unlocked: isUnlocked,
        completed: progress?.isCompleted || false,
        progress: progress ? Math.round((progress.chaptersCompleted?.length || 0) / Math.max(story.totalChapters || 1, 1) * 100) : 0,
        bestWpm: progress?.averageWpm || 0,
        bestAccuracy: progress?.averageAccuracy || 0,
        stars: progress ? Math.min(progress.chaptersCompleted?.length || 0, 3) : 0,
        wpmGoal: story.wpmGoal || 60,
        accuracyGoal: story.accuracyGoal || 90,
        xpReward: story.xpReward || 100,
        goldReward: story.goldReward || 50,
      };
    });
  }

  async getStoryChapters(storyId: string, userId: string) {
    const story = await this.prisma.story.findFirst({
      where: { id: storyId, deletedAt: null },
      include: { chapters: { orderBy: { chapterNumber: 'asc' } } },
    });

    if (!story) throw new NotFoundException('Story not found');

    const progress = await this.prisma.storyProgress.findUnique({
      where: { userId_storyId: { userId, storyId } },
    });

    const chaptersCompleted = (progress?.chaptersCompleted as number[]) || [];

    return {
      id: story.id,
      title: story.title,
      description: story.description,
      level: story.level,
      difficulty: story.difficulty,
      genre: story.genre,
      coverImageUrl: story.coverImageUrl,
      totalChapters: story.totalChapters || story.chapters?.length || 0,
      wpmGoal: story.wpmGoal || 60,
      accuracyGoal: story.accuracyGoal || 90,
      xpReward: story.xpReward || 100,
      goldReward: story.goldReward || 50,
      chapters: story.chapters.map((ch: any) => {
        const isCompleted = chaptersCompleted.includes(ch.chapterNumber);
        return {
          id: ch.id,
          title: ch.title,
          content: ch.content,
          chapterNumber: ch.chapterNumber,
          wordCount: ch.wordCount,
          summary: ch.summary || ch.content?.slice(0, 200) || '',
          requiredWpm: ch.requiredWpm || story.wpmGoal || 60,
          requiredAccuracy: ch.requiredAccuracy || story.accuracyGoal || 90,
          xpReward: ch.xpReward || 25,
          goldReward: ch.coinReward || 10,
          completed: isCompleted,
          bestWpm: progress?.averageWpm || 0,
          bestAccuracy: progress?.averageAccuracy || 0,
          stars: isCompleted ? 1 : 0,
        };
      }),
    };
  }

  async submitChapterResult(userId: string, chapterId: string, wpm: number, accuracy: number, completed: boolean) {
    let stars = 0;
    if (completed) stars = 1;
    if (wpm >= 60 && accuracy >= 95) stars = 3;
    else if (wpm >= 45 && accuracy >= 90) stars = 2;

    const chapter = await this.prisma.storyChapter.findUnique({
      where: { id: chapterId },
      include: { story: true },
    });
    if (!chapter) throw new NotFoundException('Chapter not found');

    const storyId = chapter.storyId;
    const totalChapters = await this.prisma.storyChapter.count({ where: { storyId } });

    const existingProgress = await this.prisma.storyProgress.findUnique({
      where: { userId_storyId: { userId, storyId } },
    });

    const chaptersCompletedSet = new Set<number>((existingProgress?.chaptersCompleted as number[]) || []);
    if (completed) chaptersCompletedSet.add(chapter.chapterNumber);
    const chaptersCompleted = [...chaptersCompletedSet].sort((a, b) => a - b);
    const isStoryComplete = chaptersCompleted.length >= totalChapters;

    const totalTimeSpent = (existingProgress?.totalTimeSpent || 0) + 60;
    const completedCount = chaptersCompleted.length;
    const averageWpm = completedCount > 0
      ? Math.round(((existingProgress?.averageWpm || 0) * (completedCount - 1) + wpm) / completedCount)
      : wpm;
    const averageAccuracy = completedCount > 0
      ? Math.round((((existingProgress?.averageAccuracy || 0) * (completedCount - 1) + accuracy) / completedCount) * 100) / 100
      : accuracy;

    const xpReward = completed ? 50 + (stars * 25) : 10;
    const goldReward = completed ? 20 + (stars * 10) : 5;

    await this.prisma.storyProgress.upsert({
      where: { userId_storyId: { userId, storyId } },
      create: {
        userId,
        storyId,
        currentChapter: Math.max(1, chapter.chapterNumber + 1),
        chaptersCompleted,
        isCompleted: isStoryComplete,
        totalTimeSpent,
        averageWpm,
        averageAccuracy,
        completedAt: isStoryComplete ? new Date() : undefined,
      },
      update: {
        currentChapter: Math.max(existingProgress?.currentChapter || 1, chapter.chapterNumber + 1),
        chaptersCompleted,
        isCompleted: isStoryComplete,
        totalTimeSpent,
        averageWpm,
        averageAccuracy,
        completedAt: isStoryComplete ? new Date() : undefined,
      },
    });

    await this.prisma.user.update({
      where: { id: userId },
      data: { totalXp: { increment: xpReward }, gold: { increment: goldReward } },
    });

    return { stars, xpEarned: xpReward, goldEarned: goldReward, storyComplete: isStoryComplete };
  }
}
