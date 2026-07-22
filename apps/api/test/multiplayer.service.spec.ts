import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException, BadRequestException, ForbiddenException, ConflictException } from '@nestjs/common';
import { MultiplayerService } from '../src/modules/multiplayer/multiplayer.service';
import { PRISMA_CLIENT } from '../src/common/modules/prisma.module';
import { MatchType, MatchStatus } from '@typingmaster/types';

jest.mock('@typingmaster/utils', () => ({
  generateRandomToken: jest.fn(() => 'ABC123'),
  getSkipTake: jest.fn((page: number, limit: number) => ({
    skip: (page - 1) * limit,
    take: limit,
  })),
}));

describe('MultiplayerService', () => {
  let service: MultiplayerService;
  let prisma: any;

  const mockPrisma = {
    multiplayerMatch: {
      create: jest.fn(),
      findUnique: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      count: jest.fn(),
      update: jest.fn(),
    },
    matchPlayer: {
      delete: jest.fn(),
      count: jest.fn(),
      update: jest.fn(),
      findMany: jest.fn(),
    },
    user: {
      findUnique: jest.fn(),
    },
    friend: {
      findMany: jest.fn(),
    },
    tournament: {
      create: jest.fn(),
      findUnique: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
    },
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MultiplayerService,
        { provide: PRISMA_CLIENT, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<MultiplayerService>(MultiplayerService);
    prisma = module.get(PRISMA_CLIENT);
  });

  describe('createMatch', () => {
    const userId = 'user-1';

    it('should create a public match', async () => {
      const input = {
        type: MatchType.PUBLIC,
        maxPlayers: 4,
        duration: 30,
        title: 'Quick Race',
      };

      const createdMatch = {
        id: 'match-1',
        type: MatchType.PUBLIC,
        status: MatchStatus.WAITING,
        maxPlayers: 4,
        duration: 30,
        title: 'Quick Race',
        roomCode: null,
        players: [{
          userId,
          isReady: true,
          isSpectator: false,
          user: {
            id: userId,
            username: 'testuser',
            displayName: 'Test User',
            avatarUrl: null,
          },
        }],
      };

      mockPrisma.multiplayerMatch.create.mockResolvedValue(createdMatch);

      const result = await service.createMatch(userId, input as any);

      expect(mockPrisma.multiplayerMatch.create).toHaveBeenCalledWith({
        data: {
          type: MatchType.PUBLIC,
          maxPlayers: 4,
          duration: 30,
          title: 'Quick Race',
          minWpm: undefined,
          maxWpm: undefined,
          roomCode: undefined,
          players: {
            create: { userId, isReady: true },
          },
        },
        include: {
          players: {
            include: {
              user: {
                select: { id: true, username: true, displayName: true, avatarUrl: true },
              },
            },
          },
        },
      });

      expect(result).toHaveProperty('id', 'match-1');
      expect(result.players).toHaveLength(1);
    });

    it('should create a private match with room code', async () => {
      const input = {
        type: MatchType.PRIVATE,
        maxPlayers: 2,
        duration: 60,
        minWpm: 30,
        maxWpm: 100,
      };

      const createdMatch = {
        id: 'match-2',
        type: MatchType.PRIVATE,
        status: MatchStatus.WAITING,
        maxPlayers: 2,
        duration: 60,
        roomCode: 'ABC123',
        players: [{
          userId,
          isReady: true,
          isSpectator: false,
          user: {
            id: userId,
            username: 'testuser',
            displayName: 'Test User',
            avatarUrl: null,
          },
        }],
      };

      mockPrisma.multiplayerMatch.create.mockResolvedValue(createdMatch);

      const result = await service.createMatch(userId, input as any);

      expect(mockPrisma.multiplayerMatch.create).toHaveBeenCalled();
      expect(result.roomCode).toBe('ABC123');
    });

    it('should create match with min and max WPM limits', async () => {
      const input = {
        type: MatchType.PUBLIC,
        maxPlayers: 4,
        duration: 30,
        minWpm: 40,
        maxWpm: 80,
      };

      mockPrisma.multiplayerMatch.create.mockResolvedValue({
        id: 'match-3',
        type: MatchType.PUBLIC,
        status: MatchStatus.WAITING,
        maxPlayers: 4,
        duration: 30,
        minWpm: 40,
        maxWpm: 80,
        players: [{
          userId,
          isReady: true,
          isSpectator: false,
          user: { id: userId, username: 'testuser', displayName: 'Test User', avatarUrl: null },
        }],
      });

      const result = await service.createMatch(userId, input as any);

      expect(result.minWpm).toBe(40);
      expect(result.maxWpm).toBe(80);
    });
  });

  describe('joinMatch', () => {
    const userId = 'user-2';
    const matchId = 'match-1';

    it('should add player to an open match', async () => {
      mockPrisma.multiplayerMatch.findUnique.mockResolvedValue({
        id: matchId,
        type: MatchType.PUBLIC,
        status: MatchStatus.WAITING,
        maxPlayers: 4,
        roomCode: null,
        players: [
          { userId: 'user-1', user: {} },
        ],
      });

      const updatedMatch = {
        id: matchId,
        type: MatchType.PUBLIC,
        status: MatchStatus.WAITING,
        maxPlayers: 4,
        players: [
          { userId: 'user-1', user: { username: 'player1' } },
          { userId, user: { username: 'player2' } },
        ],
      };

      mockPrisma.multiplayerMatch.update.mockResolvedValue(updatedMatch);

      const result = await service.joinMatch(userId, matchId);

      expect(result.players).toHaveLength(2);
      expect(mockPrisma.multiplayerMatch.update).toHaveBeenCalledWith({
        where: { id: matchId },
        data: {
          players: {
            create: { userId },
          },
        },
        include: expect.any(Object),
      });
    });

    it('should require room code for private matches', async () => {
      mockPrisma.multiplayerMatch.findUnique.mockResolvedValue({
        id: matchId,
        type: MatchType.PRIVATE,
        status: MatchStatus.WAITING,
        roomCode: 'SECRET',
        players: [],
      });

      await expect(service.joinMatch(userId, matchId)).rejects.toThrow(ForbiddenException);
    });

    it('should accept valid room code for private matches', async () => {
      mockPrisma.multiplayerMatch.findUnique.mockResolvedValue({
        id: matchId,
        type: MatchType.PRIVATE,
        status: MatchStatus.WAITING,
        maxPlayers: 4,
        roomCode: 'SECRET',
        players: [],
      });

      const updatedMatch = {
        id: matchId,
        type: MatchType.PRIVATE,
        status: MatchStatus.WAITING,
        players: [{ userId, user: { username: 'player2' } }],
      };

      mockPrisma.multiplayerMatch.update.mockResolvedValue(updatedMatch);

      const result = await service.joinMatch(userId, matchId, 'SECRET');

      expect(result.players).toHaveLength(1);
    });

    it('should throw NotFoundException if match does not exist', async () => {
      mockPrisma.multiplayerMatch.findUnique.mockResolvedValue(null);

      await expect(service.joinMatch(userId, 'nonexistent')).rejects.toThrow(NotFoundException);
    });

    it('should throw BadRequestException if match is not waiting', async () => {
      mockPrisma.multiplayerMatch.findUnique.mockResolvedValue({
        id: matchId,
        type: MatchType.PUBLIC,
        status: MatchStatus.IN_PROGRESS,
        players: [],
      });

      await expect(service.joinMatch(userId, matchId)).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException if match is full', async () => {
      mockPrisma.multiplayerMatch.findUnique.mockResolvedValue({
        id: matchId,
        type: MatchType.PUBLIC,
        status: MatchStatus.WAITING,
        maxPlayers: 2,
        players: [{ userId: 'user-1' }, { userId: 'user-3' }],
      });

      await expect(service.joinMatch(userId, matchId)).rejects.toThrow(BadRequestException);
    });

    it('should throw ConflictException if already joined', async () => {
      mockPrisma.multiplayerMatch.findUnique.mockResolvedValue({
        id: matchId,
        type: MatchType.PUBLIC,
        status: MatchStatus.WAITING,
        players: [{ userId }],
      });

      await expect(service.joinMatch(userId, matchId)).rejects.toThrow(ConflictException);
    });
  });

  describe('leaveMatch', () => {
    const userId = 'user-1';
    const matchId = 'match-1';

    it('should remove player from match', async () => {
      mockPrisma.multiplayerMatch.findUnique.mockResolvedValue({
        id: matchId,
        type: MatchType.PUBLIC,
        status: MatchStatus.WAITING,
        players: [{ userId }, { userId: 'user-2' }],
      });

      mockPrisma.matchPlayer.delete.mockResolvedValue({});
      mockPrisma.matchPlayer.count.mockResolvedValue(1);

      const result = await service.leaveMatch(userId, matchId);

      expect(mockPrisma.matchPlayer.delete).toHaveBeenCalledWith({
        where: { matchId_userId: { matchId, userId } },
      });
      expect(result.message).toBe('Left match successfully');
    });

    it('should cancel match if no players remain', async () => {
      mockPrisma.multiplayerMatch.findUnique.mockResolvedValue({
        id: matchId,
        type: MatchType.PUBLIC,
        status: MatchStatus.WAITING,
        players: [{ userId }],
      });

      mockPrisma.matchPlayer.delete.mockResolvedValue({});
      mockPrisma.matchPlayer.count.mockResolvedValue(0);

      await service.leaveMatch(userId, matchId);

      expect(mockPrisma.multiplayerMatch.update).toHaveBeenCalledWith({
        where: { id: matchId },
        data: { status: MatchStatus.CANCELLED },
      });
    });

    it('should throw NotFoundException if match not found', async () => {
      mockPrisma.multiplayerMatch.findUnique.mockResolvedValue(null);

      await expect(service.leaveMatch(userId, matchId)).rejects.toThrow(NotFoundException);
    });

    it('should throw BadRequestException if user is not a participant', async () => {
      mockPrisma.multiplayerMatch.findUnique.mockResolvedValue({
        id: matchId,
        type: MatchType.PUBLIC,
        status: MatchStatus.WAITING,
        players: [{ userId: 'user-2' }],
      });

      await expect(service.leaveMatch(userId, matchId)).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException if match is in progress', async () => {
      mockPrisma.multiplayerMatch.findUnique.mockResolvedValue({
        id: matchId,
        type: MatchType.PUBLIC,
        status: MatchStatus.IN_PROGRESS,
        players: [{ userId }],
      });

      await expect(service.leaveMatch(userId, matchId)).rejects.toThrow(BadRequestException);
    });
  });

  describe('submitMatchResult', () => {
    const userId = 'user-1';
    const matchId = 'match-1';
    const result = { wpm: 80, accuracy: 95.5, progress: 100, errors: 3 };

    it('should update player stats and finish match when all done', async () => {
      mockPrisma.multiplayerMatch.findUnique.mockResolvedValue({
        id: matchId,
        status: MatchStatus.IN_PROGRESS,
        players: [{ userId }, { userId: 'user-2' }],
      });

      mockPrisma.matchPlayer.update.mockResolvedValue({});
      mockPrisma.matchPlayer.count.mockResolvedValueOnce(1).mockResolvedValueOnce(2);

      mockPrisma.matchPlayer.findMany.mockResolvedValue([
        { id: 'mp1', userId, score: 7640 },
        { id: 'mp2', userId: 'user-2', score: 7000 },
      ]);

      const submitted = await service.submitMatchResult(userId, matchId, result);

      expect(submitted.score).toBeGreaterThan(0);
      expect(submitted.wpm).toBe(80);
      expect(submitted.accuracy).toBe(95.5);

      expect(mockPrisma.multiplayerMatch.update).toHaveBeenCalledWith({
        where: { id: matchId },
        data: {
          status: MatchStatus.FINISHED,
          finishedAt: expect.any(Date),
        },
      });
    });

    it('should throw NotFoundException if match not found', async () => {
      mockPrisma.multiplayerMatch.findUnique.mockResolvedValue(null);

      await expect(service.submitMatchResult(userId, matchId, result)).rejects.toThrow(NotFoundException);
    });

    it('should throw BadRequestException if match not in progress', async () => {
      mockPrisma.multiplayerMatch.findUnique.mockResolvedValue({
        id: matchId,
        status: MatchStatus.WAITING,
        players: [{ userId }],
      });

      await expect(service.submitMatchResult(userId, matchId, result)).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException if user is not a participant', async () => {
      mockPrisma.multiplayerMatch.findUnique.mockResolvedValue({
        id: matchId,
        status: MatchStatus.IN_PROGRESS,
        players: [{ userId: 'user-2' }],
      });

      await expect(service.submitMatchResult(userId, matchId, result)).rejects.toThrow(BadRequestException);
    });

    it('should not finish match if not all players finished', async () => {
      mockPrisma.multiplayerMatch.findUnique.mockResolvedValue({
        id: matchId,
        status: MatchStatus.IN_PROGRESS,
        players: [{ userId }, { userId: 'user-2' }, { userId: 'user-3' }],
      });

      mockPrisma.matchPlayer.update.mockResolvedValue({});
      mockPrisma.matchPlayer.count.mockResolvedValue(1);

      const submitted = await service.submitMatchResult(userId, matchId, result);

      expect(submitted).toBeDefined();
      // Should NOT have updated match status since not all finished
      expect(mockPrisma.multiplayerMatch.update).not.toHaveBeenCalled();
    });

    it('should assign ranks when match finishes', async () => {
      mockPrisma.multiplayerMatch.findUnique.mockResolvedValue({
        id: matchId,
        status: MatchStatus.IN_PROGRESS,
        players: [{ userId }, { userId: 'user-2' }],
      });

      mockPrisma.matchPlayer.update.mockResolvedValue({});
      mockPrisma.matchPlayer.count.mockResolvedValueOnce(1).mockResolvedValueOnce(2);

      const sortedPlayers = [
        { id: 'mp1', userId, score: 7640 },
        { id: 'mp2', userId: 'user-2', score: 7000 },
      ];
      mockPrisma.matchPlayer.findMany.mockResolvedValue(sortedPlayers);

      await service.submitMatchResult(userId, matchId, result);

      // Player with highest score should get rank 1
      expect(mockPrisma.matchPlayer.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'mp1' },
          data: { rank: 1 },
        }),
      );
      expect(mockPrisma.matchPlayer.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'mp2' },
          data: { rank: 2 },
        }),
      );
    });
  });

  describe('getLeaderboard', () => {
    it('should return sorted global leaderboard entries', async () => {
      const entries = [
        { score: 8000, wpm: 100, accuracy: 97, user: { id: 'u1', username: 'speedster', displayName: null, avatarUrl: null, level: 10 } },
        { score: 7500, wpm: 95, accuracy: 96, user: { id: 'u2', username: 'typist', displayName: 'Typist', avatarUrl: null, level: 8 } },
        { score: 7000, wpm: 90, accuracy: 95, user: { id: 'u3', username: 'beginner', displayName: null, avatarUrl: null, level: 5 } },
      ];

      mockPrisma.matchPlayer.findMany.mockResolvedValue(entries);
      mockPrisma.matchPlayer.count.mockResolvedValue(3);

      const result = await service.getLeaderboard({ type: 'global', page: 1, limit: 20 });

      expect(result.type).toBe('global');
      expect(result.entries).toHaveLength(3);
      expect(result.entries[0].rank).toBe(1);
      expect(result.entries[1].rank).toBe(2);
      expect(result.entries[2].rank).toBe(3);
      expect(result.meta.total).toBe(3);
    });

    it('should return weekly leaderboard with date filter', async () => {
      mockPrisma.matchPlayer.findMany.mockResolvedValue([]);
      mockPrisma.matchPlayer.count.mockResolvedValue(0);

      const result = await service.getLeaderboard({ type: 'weekly', page: 1, limit: 10 });

      expect(result.type).toBe('weekly');
      expect(mockPrisma.matchPlayer.findMany).toHaveBeenCalled();
    });

    it('should return monthly leaderboard with date filter', async () => {
      mockPrisma.matchPlayer.findMany.mockResolvedValue([]);
      mockPrisma.matchPlayer.count.mockResolvedValue(0);

      const result = await service.getLeaderboard({ type: 'monthly', page: 1, limit: 10 });

      expect(result.type).toBe('monthly');
      expect(mockPrisma.matchPlayer.findMany).toHaveBeenCalled();
    });

    it('should return friends leaderboard filtered by friends', async () => {
      const userId = 'user-1';
      mockPrisma.friend.findMany.mockResolvedValue([
        { userId, friendId: 'friend-1' },
        { userId: 'friend-2', friendId: userId },
      ]);

      mockPrisma.matchPlayer.findMany.mockResolvedValue([]);
      mockPrisma.matchPlayer.count.mockResolvedValue(0);

      await service.getLeaderboard({ type: 'friends', userId, page: 1, limit: 20 });

      expect(mockPrisma.matchPlayer.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            userId: { in: expect.arrayContaining([userId, 'friend-1', 'friend-2']) },
          }),
        }),
      );
    });

    it('should return empty entries when no data exists', async () => {
      mockPrisma.matchPlayer.findMany.mockResolvedValue([]);
      mockPrisma.matchPlayer.count.mockResolvedValue(0);

      const result = await service.getLeaderboard({ type: 'global', page: 1, limit: 20 });

      expect(result.entries).toEqual([]);
      expect(result.meta.total).toBe(0);
    });

    it('should handle pagination correctly', async () => {
      mockPrisma.matchPlayer.findMany.mockResolvedValue([]);
      mockPrisma.matchPlayer.count.mockResolvedValue(50);

      const result = await service.getLeaderboard({ type: 'global', page: 3, limit: 10 });

      expect(result.meta.page).toBe(3);
      expect(result.meta.limit).toBe(10);
      expect(result.meta.totalPages).toBe(5);
      expect(result.meta.hasNext).toBe(true);
      expect(result.meta.hasPrev).toBe(true);
    });
  });
});
