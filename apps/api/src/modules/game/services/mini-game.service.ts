import { Injectable, NotFoundException, BadRequestException, Inject, Logger } from '@nestjs/common';
import { PRISMA_CLIENT } from '../../../common/modules/prisma.module';
import { PrismaClient } from '@typingmaster/database';

@Injectable()
export class MiniGameService {
  private readonly logger = new Logger(MiniGameService.name);

  constructor(@Inject(PRISMA_CLIENT) private prisma: PrismaClient) {}

  async getMiniGames() {
    const games = await this.prisma.miniGame.findMany({
      orderBy: { createdAt: 'asc' },
    });

    if (games.length === 0) {
      await this.seedMiniGames();
      return this.getMiniGames();
    }

    return games;
  }

  async startGame(userId: string, gameId: string) {
    const game = await this.prisma.miniGame.findUnique({ where: { id: gameId } });
    if (!game) throw new NotFoundException('Mini-game not found');

    return {
      game,
      startedAt: new Date().toISOString(),
      duration: game.duration,
      rules: typeof game.rules === 'string' ? JSON.parse(game.rules) : game.rules,
    };
  }

  async submitScore(
    userId: string,
    gameId: string,
    data: { score: number; wpm?: number; accuracy?: number },
  ) {
    const game = await this.prisma.miniGame.findUnique({ where: { id: gameId } });
    if (!game) throw new NotFoundException('Mini-game not found');

    const { score, wpm, accuracy } = data;

    const result = await this.prisma.$transaction(async (tx) => {
      if (score > game.highScore) {
        await tx.miniGame.update({
          where: { id: gameId },
          data: { highScore: score },
        });
      }

      const scoreEntry = await tx.miniGameScore.create({
        data: {
          miniGameId: gameId,
          userId,
          score,
          wpm: wpm || null,
          accuracy: accuracy || null,
          duration: game.duration,
        },
      });

      const userBest = await tx.miniGameScore.findFirst({
        where: { miniGameId: gameId, userId },
        orderBy: { score: 'desc' },
      });

      const allScores = await tx.miniGameScore.findMany({
        where: { miniGameId: gameId },
        orderBy: { score: 'desc' },
        take: 1,
      });

      return {
        scoreEntry,
        isNewPersonalBest: userBest ? score === userBest.score : true,
        isNewGlobalHighScore: score > game.highScore,
        globalHighScore: allScores[0]?.score || score,
      };
    });

    // Reward XP and coins for playing
    const xpReward = Math.max(5, Math.floor(score / 10));
    const coinReward = Math.max(1, Math.floor(score / 50));

    await this.prisma.user.update({
      where: { id: userId },
      data: {
        xp: { increment: xpReward },
        coins: { increment: coinReward },
      },
    });

    await this.prisma.xpTransaction.create({
      data: { userId, amount: xpReward, source: 'mini_game', referenceId: gameId, description: `Score in ${game.name}: ${score}` },
    });

    return {
      ...result,
      xpEarned: xpReward,
      coinsEarned: coinReward,
    };
  }

  async getLeaderboard(gameId: string, limit = 50) {
    const game = await this.prisma.miniGame.findUnique({ where: { id: gameId } });
    if (!game) throw new NotFoundException('Mini-game not found');

    const scores = await this.prisma.miniGameScore.findMany({
      where: { miniGameId: gameId },
      orderBy: { score: 'desc' },
      take: limit,
      include: {
        user: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
      },
    });

    return scores.map((s, i) => ({
      rank: i + 1,
      userId: s.user.id,
      username: s.user.username,
      displayName: s.user.displayName,
      avatarUrl: s.user.avatarUrl,
      score: s.score,
      wpm: s.wpm,
      accuracy: s.accuracy,
      playedAt: s.playedAt,
    }));
  }

  async getMyHighScores(userId: string) {
    const games = await this.prisma.miniGame.findMany();
    const results: any[] = [];

    for (const game of games) {
      const best = await this.prisma.miniGameScore.findFirst({
        where: { miniGameId: game.id, userId },
        orderBy: { score: 'desc' },
      });
      results.push({
        gameId: game.id,
        gameName: game.name,
        gameType: game.type,
        bestScore: best?.score || 0,
        bestWpm: best?.wpm || null,
        bestAccuracy: best?.accuracy || null,
        totalPlays: await this.prisma.miniGameScore.count({ where: { miniGameId: game.id, userId } }),
      });
    }

    return results;
  }

  private async seedMiniGames() {
    const existing = await this.prisma.miniGame.findFirst();
    if (existing) return;

    const games = [
      {
        name: 'Word Blast',
        description: 'Type words as fast as they appear before they reach the top! Speed and accuracy are key.',
        type: 'WORD_BLAST',
        difficulty: 'EASY',
        duration: 30,
        rules: { wordSpeed: 1, spawnInterval: 2, maxWords: 5, wordLength: 'short' },
        highScore: 0,
      },
      {
        name: 'Keyboard Ninja',
        description: 'Slice through falling letters by typing the correct key before they hit the ground.',
        type: 'KEYBOARD_NINJA',
        difficulty: 'MEDIUM',
        duration: 45,
        rules: { fallSpeed: 1, spawnInterval: 1.5, keyRange: 'a-z', lives: 3 },
        highScore: 0,
      },
      {
        name: 'Speed Run',
        description: 'A pre-written paragraph appears. Type it perfectly as fast as you can. One mistake and you restart!',
        type: 'SPEED_RUN',
        difficulty: 'HARD',
        duration: 60,
        rules: { textLength: 200, permadeath: true, bonusWords: true },
        highScore: 0,
      },
      {
        name: 'Letter Rain',
        description: 'Letters rain down from the sky. Type them to clear them before they pile up!',
        type: 'LETTER_RAIN',
        difficulty: 'EASY',
        duration: 30,
        rules: { rainSpeed: 1, maxLetters: 10, comboBonus: true, letterPool: 'all' },
        highScore: 0,
      },
    ];

    for (const g of games) {
      await this.prisma.miniGame.create({ data: g });
    }
    this.logger.log('Mini-games seeded');
  }
}
