import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { AchievementsService } from '../src/modules/achievements/achievements.service';
import { PRISMA_CLIENT } from '../src/common/modules/prisma.module';

describe('AchievementsService', () => {
  let service: AchievementsService;
  let prisma: any;

  const mockPrisma = {
    achievement: {
      findMany: jest.fn(),
    },
    userAchievement: {
      findMany: jest.fn(),
      upsert: jest.fn(),
    },
    userBadge: {
      findMany: jest.fn(),
    },
    xpTransaction: {
      count: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
    },
    coinTransaction: {
      count: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
    },
    user: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AchievementsService,
        { provide: PRISMA_CLIENT, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<AchievementsService>(AchievementsService);
    prisma = module.get(PRISMA_CLIENT);
  });

  describe('findAll', () => {
    it('should return paginated achievements ordered by order asc', async () => {
      const achievements = [
        { id: 'a1', title: 'First Steps', order: 1, criteria: { type: 'lessons_completed', condition: '>=', value: 1 } },
        { id: 'a2', title: 'Speedster', order: 2, criteria: { type: 'wpm_reached', condition: '>=', value: 50 } },
        { id: 'a3', title: 'Accuracy King', order: 3, criteria: { type: 'accuracy_reached', condition: '>=', value: 95 } },
      ];

      mockPrisma.achievement.findMany.mockResolvedValue(achievements);

      const result = await service.findAll();

      expect(mockPrisma.achievement.findMany).toHaveBeenCalledWith({ orderBy: { order: 'asc' } });
      expect(result).toEqual(achievements);
      expect(result).toHaveLength(3);
    });

    it('should return empty array when no achievements exist', async () => {
      mockPrisma.achievement.findMany.mockResolvedValue([]);

      const result = await service.findAll();

      expect(result).toEqual([]);
    });

    it('should maintain correct ordering', async () => {
      const achievements = [
        { id: 'a3', title: 'C', order: 3 },
        { id: 'a1', title: 'A', order: 1 },
        { id: 'a2', title: 'B', order: 2 },
      ];

      mockPrisma.achievement.findMany.mockResolvedValue(achievements);

      const result = await service.findAll();

      expect(result[0].order).toBeLessThanOrEqual(result[1].order);
      expect(result[1].order).toBeLessThanOrEqual(result[2].order);
    });
  });

  describe('getUserAchievements', () => {
    const userId = 'user-1';

    it('should return achievements with user progress', async () => {
      const achievements = [
        { id: 'a1', title: 'First Steps', order: 1, criteria: { type: 'lessons_completed', condition: '>=', value: 1 }, xpReward: 50, coinReward: 10 },
        { id: 'a2', title: 'Speedster', order: 2, criteria: { type: 'wpm_reached', condition: '>=', value: 50 }, xpReward: 100, coinReward: 25 },
      ];

      const userAchievements = [
        { achievementId: 'a1', progress: 1, isCompleted: true, unlockedAt: new Date('2024-01-01') },
      ];

      mockPrisma.achievement.findMany.mockResolvedValue(achievements);
      mockPrisma.userAchievement.findMany.mockResolvedValue(userAchievements);

      const result = await service.getUserAchievements(userId);

      expect(result).toHaveLength(2);

      const completed = result.find((a: any) => a.id === 'a1');
      expect(completed.isCompleted).toBe(true);
      expect(completed.progress).toBe(1);
      expect(completed.unlockedAt).toBeInstanceOf(Date);

      const notCompleted = result.find((a: any) => a.id === 'a2');
      expect(notCompleted.isCompleted).toBe(false);
      expect(notCompleted.progress).toBe(0);
      expect(notCompleted.unlockedAt).toBeNull();
    });

    it('should handle user with no progress', async () => {
      const achievements = [
        { id: 'a1', title: 'First Steps', order: 1, criteria: {} },
      ];

      mockPrisma.achievement.findMany.mockResolvedValue(achievements);
      mockPrisma.userAchievement.findMany.mockResolvedValue([]);

      const result = await service.getUserAchievements(userId);

      expect(result).toHaveLength(1);
      expect(result[0].progress).toBe(0);
      expect(result[0].isCompleted).toBe(false);
      expect(result[0].unlockedAt).toBeNull();
    });
  });

  describe('getLevelProgress', () => {
    const userId = 'user-1';

    it('should return correct level info for a user', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({
        id: userId,
        xp: 1500,
        level: 5,
      });

      const result = await service.getLevelProgress(userId);

      expect(result).toMatchObject({
        level: 5,
        currentXp: 1500,
      });
      expect(result).toHaveProperty('xpRequired');
      expect(result).toHaveProperty('xpToNext');
      expect(result).toHaveProperty('title');
      expect(result).toHaveProperty('xpIntoLevel');
      expect(result).toHaveProperty('progressMax');
      expect(result).toHaveProperty('percentage');
      expect(typeof result.percentage).toBe('number');
      expect(result.percentage).toBeGreaterThanOrEqual(0);
      expect(result.percentage).toBeLessThanOrEqual(100);
    });

    it('should return 100% when at max level', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({
        id: userId,
        xp: 500000,
        level: 100,
      });

      const result = await service.getLevelProgress(userId);

      expect(result.percentage).toBe(100);
    });

    it('should return 0% at the start of a level', async () => {
      // xpForLevel(5) = 100*5*4 = 2000
      mockPrisma.user.findUnique.mockResolvedValue({
        id: userId,
        xp: 2000,
        level: 5,
      });

      const result = await service.getLevelProgress(userId);

      expect(result.xpIntoLevel).toBe(0);
    });

    it('should throw NotFoundException for non-existent user', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);

      await expect(service.getLevelProgress('nonexistent')).rejects.toThrow(NotFoundException);
    });

    it('should return appropriate level title', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({
        id: userId,
        xp: 0,
        level: 1,
      });

      const result = await service.getLevelProgress(userId);

      expect(result.title).toBe('Novice Typist');
    });
  });

  describe('checkAndUnlock', () => {
    const userId = 'user-1';
    const mockResult = {
      wpm: 60,
      accuracy: 95,
      xpEarned: 100,
      coinsEarned: 25,
      wordsTyped: 120,
      timeSeconds: 30,
    };

    beforeEach(() => {
      mockPrisma.user.findUnique.mockImplementation((args: any) => {
        if (args?.where?.id === userId) {
          return Promise.resolve({
            id: userId,
            xp: 500,
            level: 3,
            streak: 5,
          });
        }
        return Promise.resolve(null);
      });

      mockPrisma.typingResult = {
        count: jest.fn().mockResolvedValue(10),
      };
    });

    it('should unlock achievement when criteria are met', async () => {
      const wpmAchievement = {
        id: 'a1',
        title: 'Speedster',
        criteria: { type: 'wpm_reached', condition: '>=', value: 50 },
        xpReward: 100,
        coinReward: 25,
      };

      mockPrisma.achievement.findMany.mockResolvedValue([wpmAchievement]);
      mockPrisma.userAchievement.findMany.mockResolvedValue([]);
      mockPrisma.userAchievement.upsert.mockResolvedValue({});
      mockPrisma.xpTransaction.create.mockResolvedValue({});
      mockPrisma.coinTransaction.create.mockResolvedValue({});
      mockPrisma.user.update.mockResolvedValue({});

      const result = await service.checkAndUnlock(userId, mockResult);

      expect(result.newlyCompleted).toHaveLength(1);
      expect(result.newlyCompleted[0].id).toBe('a1');
    });

    it('should not unlock achievement if criteria not met', async () => {
      const wpmAchievement = {
        id: 'a1',
        title: 'Speed Demon',
        criteria: { type: 'wpm_reached', condition: '>=', value: 100 },
        xpReward: 200,
        coinReward: 50,
      };

      mockPrisma.achievement.findMany.mockResolvedValue([wpmAchievement]);
      mockPrisma.userAchievement.findMany.mockResolvedValue([]);
      mockPrisma.userAchievement.upsert.mockResolvedValue({});

      const result = await service.checkAndUnlock(userId, mockResult);

      expect(result.newlyCompleted).toHaveLength(0);
    });

    it('should not re-unlock already completed achievements', async () => {
      const wpmAchievement = {
        id: 'a1',
        title: 'Speedster',
        criteria: { type: 'wpm_reached', condition: '>=', value: 50 },
        xpReward: 100,
        coinReward: 25,
      };

      mockPrisma.achievement.findMany.mockResolvedValue([wpmAchievement]);
      mockPrisma.userAchievement.findMany.mockResolvedValue([
        { achievementId: 'a1', progress: 60, isCompleted: true, unlockedAt: new Date('2024-01-01') },
      ]);

      const result = await service.checkAndUnlock(userId, mockResult);

      expect(result.newlyCompleted).toHaveLength(0);
    });

    it('should handle lessons_completed criteria type', async () => {
      const lessonsAchievement = {
        id: 'a2',
        title: 'Dedicated',
        criteria: { type: 'lessons_completed', condition: '>=', value: 5 },
        xpReward: 75,
        coinReward: 15,
      };

      mockPrisma.achievement.findMany.mockResolvedValue([lessonsAchievement]);
      mockPrisma.userAchievement.findMany.mockResolvedValue([]);
      mockPrisma.userAchievement.upsert.mockResolvedValue({});

      const result = await service.checkAndUnlock(userId, mockResult);

      expect(result.newlyCompleted).toHaveLength(1);
    });

    it('should handle streak_reached criteria type', async () => {
      const streakAchievement = {
        id: 'a3',
        title: 'Consistent',
        criteria: { type: 'streak_reached', condition: '>=', value: 5 },
        xpReward: 150,
        coinReward: 30,
      };

      mockPrisma.achievement.findMany.mockResolvedValue([streakAchievement]);
      mockPrisma.userAchievement.findMany.mockResolvedValue([]);
      mockPrisma.userAchievement.upsert.mockResolvedValue({});

      const result = await service.checkAndUnlock(userId, mockResult);

      expect(result.newlyCompleted).toHaveLength(1);
    });

    it('should handle total_xp criteria type', async () => {
      const xpAchievement = {
        id: 'a4',
        title: 'XP Grinder',
        criteria: { type: 'total_xp', condition: '>=', value: 600 },
        xpReward: 200,
        coinReward: 50,
      };

      mockPrisma.achievement.findMany.mockResolvedValue([xpAchievement]);
      mockPrisma.userAchievement.findMany.mockResolvedValue([]);
      mockPrisma.userAchievement.upsert.mockResolvedValue({});

      const result = await service.checkAndUnlock(userId, mockResult);

      expect(result.newlyCompleted).toHaveLength(1);
    });

    it('should handle words_typed criteria type', async () => {
      const wordsAchievement = {
        id: 'a5',
        title: 'Word Wizard',
        criteria: { type: 'words_typed', condition: '>=', value: 100 },
        xpReward: 50,
        coinReward: 10,
      };

      mockPrisma.achievement.findMany.mockResolvedValue([wordsAchievement]);
      mockPrisma.userAchievement.findMany.mockResolvedValue([]);
      mockPrisma.userAchievement.upsert.mockResolvedValue({});

      const result = await service.checkAndUnlock(userId, mockResult);

      expect(result.newlyCompleted).toHaveLength(1);
    });

    it('should handle time_typed criteria type', async () => {
      const timeAchievement = {
        id: 'a6',
        title: 'Marathon',
        criteria: { type: 'time_typed', condition: '>=', value: 25 },
        xpReward: 80,
        coinReward: 20,
      };

      mockPrisma.achievement.findMany.mockResolvedValue([timeAchievement]);
      mockPrisma.userAchievement.findMany.mockResolvedValue([]);
      mockPrisma.userAchievement.upsert.mockResolvedValue({});

      const result = await service.checkAndUnlock(userId, mockResult);

      expect(result.newlyCompleted).toHaveLength(1);
    });

    it('should handle unknown criteria type gracefully', async () => {
      const unknownAchievement = {
        id: 'a7',
        title: 'Mystery',
        criteria: { type: 'unknown_type', condition: '>=', value: 1 },
        xpReward: 10,
        coinReward: 5,
      };

      mockPrisma.achievement.findMany.mockResolvedValue([unknownAchievement]);
      mockPrisma.userAchievement.findMany.mockResolvedValue([]);

      const result = await service.checkAndUnlock(userId, mockResult);

      expect(result.newlyCompleted).toHaveLength(0);
    });

    it('should throw NotFoundException for non-existent user', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);

      await expect(service.checkAndUnlock('nonexistent', mockResult)).rejects.toThrow(NotFoundException);
    });

    it('should award XP and coins for newly unlocked achievements', async () => {
      const achievements = [
        {
          id: 'a1', title: 'Speedster', criteria: { type: 'wpm_reached', condition: '>=', value: 50 },
          xpReward: 100, coinReward: 25,
        },
        {
          id: 'a2', title: 'Accurate', criteria: { type: 'accuracy_reached', condition: '>=', value: 90 },
          xpReward: 75, coinReward: 15,
        },
      ];

      mockPrisma.achievement.findMany.mockResolvedValue(achievements);
      mockPrisma.userAchievement.findMany.mockResolvedValue([]);
      mockPrisma.userAchievement.upsert.mockResolvedValue({});
      mockPrisma.xpTransaction.create.mockResolvedValue({});
      mockPrisma.coinTransaction.create.mockResolvedValue({});
      mockPrisma.user.update.mockResolvedValue({});

      await service.checkAndUnlock(userId, mockResult);

      expect(mockPrisma.user.update).toHaveBeenCalledWith({
        where: { id: userId },
        data: {
          xp: { increment: 175 },
          coins: { increment: 40 },
        },
      });
    });
  });
});
