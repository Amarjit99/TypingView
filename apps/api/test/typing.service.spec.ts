import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { TypingService } from '../src/modules/typing/typing.service';
import { PRISMA_CLIENT } from '../src/common/modules/prisma.module';

describe('TypingService', () => {
  let service: TypingService;
  let prisma: any;

  const mockPrisma = {
    user: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    typingResult: {
      create: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
      aggregate: jest.fn(),
      groupBy: jest.fn(),
    },
    xpTransaction: { create: jest.fn() },
    coinTransaction: { create: jest.fn() },
    dailyActivity: { upsert: jest.fn() },
    achievement: { findMany: jest.fn() },
    userAchievement: {
      findUnique: jest.fn(),
      upsert: jest.fn(),
    },
    $transaction: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TypingService,
        { provide: PRISMA_CLIENT, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<TypingService>(TypingService);
    prisma = module.get(PRISMA_CLIENT);
    jest.clearAllMocks();
  });

  describe('submitResult', () => {
    const userId = 'user-1';
    const submitInput = {
      lessonId: 'lesson-1',
      wpm: 75,
      rawWpm: 80,
      accuracy: 95.5,
      correctChars: 300,
      incorrectChars: 15,
      missedChars: 5,
      totalChars: 320,
      timeSeconds: 60,
      wordsTyped: 60,
      difficulty: 'intermediate',
      lessonType: 'timed',
      textLength: 320,
      consistency: 90,
      errors: [],
      heatmapData: {},
      keyDurationData: {},
    };

    const mockUser = {
      xp: 500,
      coins: 100,
      totalLessons: 49,
      totalTimeTyped: 3000,
      bestWpm: 70,
      bestAccuracy: 90,
      averageWpm: 65,
      averageAccuracy: 88,
      streak: 5,
      longestStreak: 10,
    };

    it('should create TypingResult and update user stats within a transaction', async () => {
      const mockResult = {
        id: 'result-1',
        ...submitInput,
        userId,
        xpEarned: 50,
        coinsEarned: 20,
      };

      mockPrisma.$transaction.mockImplementation(async (cb: any) => {
        const tx = {
          typingResult: {
            create: jest.fn().mockResolvedValue(mockResult),
          },
          user: {
            findUnique: jest.fn().mockResolvedValue(mockUser),
            update: jest.fn().mockResolvedValue({}),
          },
          xpTransaction: { create: jest.fn().mockResolvedValue({}) },
          coinTransaction: { create: jest.fn().mockResolvedValue({}) },
          dailyActivity: { upsert: jest.fn().mockResolvedValue({}) },
          achievement: { findMany: jest.fn().mockResolvedValue([]) },
          userAchievement: {
            findUnique: jest.fn().mockResolvedValue(null),
            upsert: jest.fn().mockResolvedValue({}),
          },
        };
        return cb(tx);
      });

      const result = await service.submitResult(userId, submitInput as any);

      expect(mockPrisma.$transaction).toHaveBeenCalled();
      expect(result).toHaveProperty('id', 'result-1');
      expect(result).toHaveProperty('xpEarned');
      expect(result).toHaveProperty('coinsEarned');
    });

    it('should update user stats correctly', async () => {
      let capturedUpdateData: any;
      mockPrisma.$transaction.mockImplementation(async (cb: any) => {
        const tx = {
          typingResult: {
            create: jest.fn().mockResolvedValue({
              id: 'result-1',
              ...submitInput,
              userId,
              xpEarned: 50,
              coinsEarned: 20,
            }),
          },
          user: {
            findUnique: jest.fn().mockResolvedValue(mockUser),
            update: jest.fn().mockImplementation(({ data }: any) => {
              capturedUpdateData = data;
              return {};
            }),
          },
          xpTransaction: { create: jest.fn().mockResolvedValue({}) },
          coinTransaction: { create: jest.fn().mockResolvedValue({}) },
          dailyActivity: { upsert: jest.fn().mockResolvedValue({}) },
          achievement: { findMany: jest.fn().mockResolvedValue([]) },
          userAchievement: {
            findUnique: jest.fn().mockResolvedValue(null),
            upsert: jest.fn().mockResolvedValue({}),
          },
        };
        return cb(tx);
      });

      await service.submitResult(userId, submitInput as any);

      const newTotalLessons = mockUser.totalLessons + 1;
      const expectedAvgWpm = Math.round(((mockUser.averageWpm * mockUser.totalLessons) + submitInput.wpm) / newTotalLessons);
      const expectedAvgAcc = Math.round((((mockUser.averageAccuracy * mockUser.totalLessons) + submitInput.accuracy) / newTotalLessons) * 100) / 100;

      expect(capturedUpdateData).toMatchObject({
        xp: { increment: expect.any(Number) },
        coins: { increment: expect.any(Number) },
        totalLessons: { increment: 1 },
        totalTimeTyped: { increment: submitInput.timeSeconds },
        averageWpm: expectedAvgWpm,
        averageAccuracy: expectedAvgAcc,
        bestWpm: submitInput.wpm,
        bestAccuracy: submitInput.accuracy,
      });
    });

    it('should create XP and coin transactions', async () => {
      const txMocks = {
        typingResult: {
          create: jest.fn().mockResolvedValue({ id: 'result-1', ...submitInput, userId, xpEarned: 50, coinsEarned: 20 }),
        },
        user: {
          findUnique: jest.fn().mockResolvedValue(mockUser),
          update: jest.fn().mockResolvedValue({}),
        },
        xpTransaction: { create: jest.fn().mockResolvedValue({}) },
        coinTransaction: { create: jest.fn().mockResolvedValue({}) },
        dailyActivity: { upsert: jest.fn().mockResolvedValue({}) },
        achievement: { findMany: jest.fn().mockResolvedValue([]) },
        userAchievement: {
          findUnique: jest.fn().mockResolvedValue(null),
          upsert: jest.fn().mockResolvedValue({}),
        },
      };

      mockPrisma.$transaction.mockImplementation(async (cb: any) => cb(txMocks));

      await service.submitResult(userId, submitInput as any);

      expect(txMocks.xpTransaction.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          userId,
          amount: expect.any(Number),
          source: 'typing_result',
          referenceId: 'result-1',
        }),
      });
      expect(txMocks.coinTransaction.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          userId,
          amount: expect.any(Number),
          source: 'typing_result',
          referenceId: 'result-1',
        }),
      });
    });

    it('should upsert daily activity', async () => {
      const txMocks = {
        typingResult: {
          create: jest.fn().mockResolvedValue({ id: 'result-1', ...submitInput, userId, xpEarned: 50, coinsEarned: 20 }),
        },
        user: {
          findUnique: jest.fn().mockResolvedValue(mockUser),
          update: jest.fn().mockResolvedValue({}),
        },
        xpTransaction: { create: jest.fn().mockResolvedValue({}) },
        coinTransaction: { create: jest.fn().mockResolvedValue({}) },
        dailyActivity: { upsert: jest.fn().mockResolvedValue({}) },
        achievement: { findMany: jest.fn().mockResolvedValue([]) },
        userAchievement: {
          findUnique: jest.fn().mockResolvedValue(null),
          upsert: jest.fn().mockResolvedValue({}),
        },
      };

      mockPrisma.$transaction.mockImplementation(async (cb: any) => cb(txMocks));

      await service.submitResult(userId, submitInput as any);

      expect(txMocks.dailyActivity.upsert).toHaveBeenCalledWith({
        where: expect.objectContaining({ userId_date: { userId } }),
        create: expect.objectContaining({
          userId,
          sessions: 1,
          lessonsCompleted: 1,
          timeTyped: submitInput.timeSeconds,
        }),
        update: expect.objectContaining({
          sessions: { increment: 1 },
          lessonsCompleted: { increment: 1 },
          timeTyped: { increment: submitInput.timeSeconds },
        }),
      });
    });
  });

  describe('getHistory', () => {
    const userId = 'user-1';

    it('should return paginated results with default filters', async () => {
      const mockResults = [
        { id: 'r1', wpm: 70, accuracy: 95, completedAt: new Date(), lessonType: 'timed', difficulty: 'intermediate' },
        { id: 'r2', wpm: 80, accuracy: 97, completedAt: new Date(), lessonType: 'timed', difficulty: 'intermediate' },
      ];

      mockPrisma.typingResult.findMany.mockResolvedValue(mockResults);
      mockPrisma.typingResult.count.mockResolvedValue(2);

      const result = await service.getHistory(userId, { page: 1, limit: 20 });

      expect(mockPrisma.typingResult.findMany).toHaveBeenCalledWith({
        where: { userId },
        orderBy: { completedAt: 'desc' },
        skip: 0,
        take: 20,
      });
      expect(result).toHaveProperty('data');
      expect(result).toHaveProperty('total', 2);
      expect(result).toHaveProperty('page', 1);
      expect(result).toHaveProperty('limit', 20);
      expect(result.data).toHaveLength(2);
    });

    it('should apply filters correctly', async () => {
      mockPrisma.typingResult.findMany.mockResolvedValue([]);
      mockPrisma.typingResult.count.mockResolvedValue(0);

      await service.getHistory(userId, {
        page: 2,
        limit: 10,
        lessonType: 'timed' as any,
        difficulty: 'advanced' as any,
        startDate: '2024-01-01',
        endDate: '2024-12-31',
        sort: 'wpm',
        order: 'asc',
      });

      expect(mockPrisma.typingResult.findMany).toHaveBeenCalledWith({
        where: {
          userId,
          lessonType: 'timed',
          difficulty: 'advanced',
          completedAt: {
            gte: expect.any(Date),
            lte: expect.any(Date),
          },
        },
        orderBy: { wpm: 'asc' },
        skip: 10,
        take: 10,
      });
    });
  });

  describe('getStats', () => {
    const userId = 'user-1';

    it('should return aggregated stats', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({
        totalLessons: 100,
        totalTimeTyped: 6000,
        averageWpm: 65,
        averageAccuracy: 92,
        bestWpm: 120,
        bestAccuracy: 99,
      });

      mockPrisma.typingResult.aggregate.mockResolvedValue({
        _sum: { totalChars: 50000 },
        _avg: { consistency: 85.5 },
      });

      mockPrisma.typingResult.findMany.mockResolvedValue([
        { wpm: 60, accuracy: 90, completedAt: new Date('2024-01-01') },
        { wpm: 70, accuracy: 95, completedAt: new Date('2024-01-02') },
      ]);

      mockPrisma.typingResult.groupBy
        .mockResolvedValueOnce([
          { lessonType: 'timed', _count: 60 },
          { lessonType: 'quote', _count: 40 },
        ])
        .mockResolvedValueOnce([
          { difficulty: 'beginner', _count: 30 },
          { difficulty: 'intermediate', _count: 50 },
          { difficulty: 'advanced', _count: 20 },
        ]);

      const result = await service.getStats(userId);

      expect(result).toMatchObject({
        totalTests: 100,
        totalTimeTyped: 6000,
        totalCharsTyped: 50000,
        averageWpm: 65,
        averageAccuracy: 92,
        bestWpm: 120,
        bestAccuracy: 99,
        averageConsistency: 85.5,
      });
      expect(result.wpmHistory).toHaveLength(2);
      expect(result.accuracyHistory).toHaveLength(2);
      expect(result.typeDistribution).toHaveProperty('timed', 60);
      expect(result.typeDistribution).toHaveProperty('quote', 40);
      expect(result.difficultyDistribution).toHaveProperty('beginner', 30);
      expect(result.difficultyDistribution).toHaveProperty('intermediate', 50);
      expect(result.difficultyDistribution).toHaveProperty('advanced', 20);
    });

    it('should handle empty history', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({
        totalLessons: 0,
        totalTimeTyped: 0,
        averageWpm: 0,
        averageAccuracy: 0,
        bestWpm: 0,
        bestAccuracy: 0,
      });

      mockPrisma.typingResult.aggregate.mockResolvedValue({
        _sum: { totalChars: null },
        _avg: { consistency: null },
      });

      mockPrisma.typingResult.findMany.mockResolvedValue([]);
      mockPrisma.typingResult.groupBy.mockResolvedValue([]).mockResolvedValue([]);

      const result = await service.getStats(userId);

      expect(result.totalTests).toBe(0);
      expect(result.totalCharsTyped).toBe(0);
      expect(result.averageConsistency).toBe(0);
      expect(result.wpmHistory).toHaveLength(0);
      expect(result.accuracyHistory).toHaveLength(0);
      expect(result.typeDistribution).toEqual({});
      expect(result.difficultyDistribution).toEqual({});
    });
  });

  describe('getWeakKeys', () => {
    const userId = 'user-1';

    it('should return finger-mapped weak key analysis', async () => {
      mockPrisma.typingResult.findMany.mockResolvedValue([
        {
          heatmapData: {
            keys: {
              a: { count: 50, errors: 10, avgDuration: 120 },
              s: { count: 40, errors: 5, avgDuration: 100 },
              z: { count: 10, errors: 8, avgDuration: 200 },
            },
          },
        },
        {
          heatmapData: {
            keys: {
              a: { count: 30, errors: 8, avgDuration: 130 },
              s: { count: 20, errors: 2, avgDuration: 105 },
            },
          },
        },
      ]);

      jest.mock('@typingmaster/utils', () => ({
        getFinger: jest.fn(),
        getHand: jest.fn(),
      }));

      const utils = await import('@typingmaster/utils');
      jest.spyOn(utils, 'getFinger').mockImplementation((key: string) => {
        const map: Record<string, string> = { a: 'pinky', s: 'ring', z: 'pinky' };
        return map[key] || 'unknown';
      });
      jest.spyOn(utils, 'getHand').mockImplementation((key: string) => {
        return 'left';
      });

      const result = await service.getWeakKeys(userId);

      expect(result).toHaveLength(3);
      expect(result[0].accuracy).toBeLessThanOrEqual(result[2].accuracy);
      expect(result.every((k: any) => k.key && k.finger && k.hand && typeof k.accuracy === 'number')).toBe(true);
    });

    it('should return empty array when no results exist', async () => {
      mockPrisma.typingResult.findMany.mockResolvedValue([]);

      const result = await service.getWeakKeys(userId);

      expect(result).toEqual([]);
    });

    it('should handle results without heatmap data', async () => {
      mockPrisma.typingResult.findMany.mockResolvedValue([
        { heatmapData: null },
        { heatmapData: { keys: null } },
      ]);

      const result = await service.getWeakKeys(userId);

      expect(result).toEqual([]);
    });
  });

  describe('getWeakFingers', () => {
    const userId = 'user-1';

    it('should return finger-based weakness analysis sorted by weakness score', async () => {
      mockPrisma.typingResult.findMany.mockResolvedValue([
        {
          heatmapData: {
            keys: {
              a: { count: 100, errors: 30 },
              s: { count: 80, errors: 10 },
              d: { count: 90, errors: 5 },
            },
          },
        },
      ]);

      const utils = await import('@typingmaster/utils');
      jest.spyOn(utils, 'getFinger').mockImplementation((key: string) => {
        const map: Record<string, string> = { a: 'pinky', s: 'ring', d: 'middle' };
        return map[key] || 'unknown';
      });

      const result = await service.getWeakFingers(userId);

      expect(result.length).toBeGreaterThan(0);
      expect(result.every((f: any) => f.finger && f.hand && typeof f.weaknessScore === 'number')).toBe(true);
      const scores = result.map((r: any) => r.weaknessScore);
      expect(scores).toEqual([...scores].sort((a, b) => b - a));
    });

    it('should return empty array when no data', async () => {
      mockPrisma.typingResult.findMany.mockResolvedValue([]);

      const result = await service.getWeakFingers(userId);

      expect(result).toEqual([]);
    });
  });
});
