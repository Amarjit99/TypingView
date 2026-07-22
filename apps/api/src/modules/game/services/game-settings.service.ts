import { Injectable, Inject } from '@nestjs/common';
import { PRISMA_CLIENT } from '../../../common/modules/prisma.module';
import type { PrismaClient } from '@typingmaster/database';

const DEFAULT_SETTINGS = {
  difficulty: 'NORMAL',
  timerDuration: 30,
  wordLength: 'medium',
  showLiveStats: true,
  autoAdvanceWords: false,
  soundEffects: true,
  musicVolume: 70,
  sfxVolume: 40,
  keypressSounds: 'click',
  theme: 'dark',
  fontSize: 'medium',
  fontFamily: 'mono',
  showAnimations: true,
  reduceMotion: false,
  keyboardLayout: 'QWERTY',
  showKeyboard: 'onFocus',
  highlightKeys: true,
};

const DIFFICULTY_CONFIG = {
  EASY: { wpmMultiplier: 0.7, accuracyMultiplier: 0.8, timeMultiplier: 1.5, hpMultiplier: 1.5 },
  NORMAL: { wpmMultiplier: 1.0, accuracyMultiplier: 1.0, timeMultiplier: 1.0, hpMultiplier: 1.0 },
  HARD: { wpmMultiplier: 1.3, accuracyMultiplier: 1.1, timeMultiplier: 0.7, hpMultiplier: 0.7 },
  EXPERT: { wpmMultiplier: 1.6, accuracyMultiplier: 1.2, timeMultiplier: 0.5, hpMultiplier: 0.5 },
};

@Injectable()
export class GameSettingsService {
  constructor(@Inject(PRISMA_CLIENT) private prisma: PrismaClient) {}

  async getSettings(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { gameSettings: true },
    });
    return { ...DEFAULT_SETTINGS, ...(user?.gameSettings || {}) };
  }

  async updateSettings(userId: string, partial: Record<string, any>) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { gameSettings: true },
    });
    const merged = { ...DEFAULT_SETTINGS, ...(user?.gameSettings || {}), ...partial };
    return this.prisma.user.update({
      where: { id: userId },
      data: { gameSettings: merged },
      select: { gameSettings: true },
    });
  }

  async resetSettings(userId: string) {
    return this.prisma.user.update({
      where: { id: userId },
      data: { gameSettings: DEFAULT_SETTINGS },
      select: { gameSettings: true },
    });
  }

  getDifficultyConfig() {
    return DIFFICULTY_CONFIG;
  }
}
