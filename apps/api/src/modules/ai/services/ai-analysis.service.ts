import { Injectable, Inject } from '@nestjs/common';
import { PRISMA_CLIENT } from '../../../common/modules/prisma.module';
import { PrismaClient } from '@typingmaster/database';

interface CharStats {
  total: number;
  errors: number;
}

interface WeakKey {
  char: string;
  accuracy: number;
  attempts: number;
}

interface FingerStats {
  total: number;
  errors: number;
}

type FingerMap = Record<string, string[]>;

@Injectable()
export class AiAnalysisService {
  private readonly fingerKeys: FingerMap = {
    'left-pinky': ['q', 'a', 'z'],
    'left-ring': ['w', 's', 'x'],
    'left-middle': ['e', 'd', 'c'],
    'left-index': ['r', 't', 'f', 'g', 'v', 'b'],
    'right-index': ['y', 'h', 'u', 'j', 'n', 'm'],
    'right-middle': ['i', 'k'],
    'right-ring': ['o', 'l'],
    'right-pinky': ['p'],
  };

  constructor(@Inject(PRISMA_CLIENT) private prisma: PrismaClient) {}

  async analyzeWeakKeys(userId: string) {
    const results = await this.prisma.typingResult.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    if (results.length < 5) return null;

    const charStats: Record<string, CharStats> = {};
    let totalErrors = 0;

    for (const r of results) {
      const errors = (r.errors ?? []) as Array<{ key?: string; expected?: string; typed?: string }>;
      totalErrors += r.totalChars || 0;

      for (const err of errors) {
        const char = (err.key ?? err.expected ?? '?').toLowerCase();
        if (!charStats[char]) charStats[char] = { total: 0, errors: 0 };
        charStats[char].errors++;
      }
    }

    if (Object.keys(charStats).length === 0) return null;

    const perCharEstimate = Object.keys(charStats).length;
    for (const char of Object.keys(charStats)) {
      charStats[char].total = Math.max(
        charStats[char].errors,
        Math.round(totalErrors / perCharEstimate / 10),
      );
    }

    const weakKeys: WeakKey[] = Object.entries(charStats)
      .filter(([c]) => /^[a-z]$/.test(c))
      .map(([char, stats]) => ({
        char,
        accuracy: Math.max(0, ((stats.total - stats.errors) / stats.total) * 100),
        attempts: stats.total,
      }))
      .sort((a, b) => a.accuracy - b.accuracy)
      .slice(0, 10);

    const fingerStats: Record<string, FingerStats> = {};
    for (const [finger, keys] of Object.entries(this.fingerKeys)) {
      fingerStats[finger] = { total: 0, errors: 0 };
      for (const key of keys) {
        if (charStats[key]) {
          fingerStats[finger].total += charStats[key].total;
          fingerStats[finger].errors += charStats[key].errors;
        }
      }
    }

    return { weakKeys, fingerStats };
  }

  async generateDrills(userId: string) {
    const analysis = await this.analyzeWeakKeys(userId);
    if (!analysis || analysis.weakKeys.length === 0) return [];

    const weakChars = analysis.weakKeys.slice(0, 5).map(k => k.char);
    const drills = [];

    drills.push({
      type: 'TARGETED',
      title: `Focus: ${weakChars.join(', ')}`,
      content: this.generateTargetedPractice(weakChars),
      difficulty: 'EASY',
      estimatedDuration: 60,
    });

    drills.push({
      type: 'FINGER_STRENGTH',
      title: 'Finger Strength Training',
      content: this.generateFingerStrengthDrill(analysis.fingerStats),
      difficulty: 'MEDIUM',
      estimatedDuration: 90,
    });

    drills.push({
      type: 'SPEED',
      title: 'Speed Builder',
      content: 'Focus on speed. Type the following words as fast as you can while maintaining accuracy.',
      difficulty: 'HARD',
      estimatedDuration: 120,
    });

    drills.push({
      type: 'ENDURANCE',
      title: 'Endurance Test',
      content: 'Long-form typing practice to build stamina. Maintain your WPM for at least 2 minutes.',
      difficulty: 'HARD',
      estimatedDuration: 180,
    });

    return drills;
  }

  private generateTargetedPractice(weakChars: string[]): string {
    const words = [
      weakChars.join(''),
      weakChars.map(c => c.toUpperCase()).join(''),
      weakChars.map(c => `${c}${c}`).join(' '),
      ...weakChars.map(c => {
        const pairs = ['ab', 'cd', 'ef', 'gh', 'ij', 'kl', 'mn', 'op', 'qr', 'st', 'uv', 'wx', 'yz'];
        return pairs.filter(p => p.includes(c)).join(' ');
      }),
    ];
    return Array(5).fill(words.join(' ')).join('. ');
  }

  private generateFingerStrengthDrill(_fingerStats: Record<string, FingerStats>): string {
    const sentences = [
      'The quick brown fox jumps over the lazy dog.',
      'Pack my box with five dozen liquor jugs.',
      'How vexingly quick daft zebras jump!',
      'Sphinx of black quartz, judge my vow.',
      'The five boxing wizards jump quickly.',
    ];
    return sentences.join(' ');
  }

  async getPersonalizedTips(userId: string) {
    const analysis = await this.analyzeWeakKeys(userId);
    const tips: { icon: string; text: string; priority: 'high' | 'medium' | 'low' }[] = [];

    if (!analysis) {
      tips.push({ icon: '📊', text: 'Complete more typing sessions for personalized tips.', priority: 'low' });
      return tips;
    }

    const weakestFinger = Object.entries(analysis.fingerStats)
      .filter(([_, s]) => s.total > 0)
      .sort(([_, a], [__, b]) => a.errors / a.total - b.errors / b.total)[0];

    if (weakestFinger) {
      tips.push({
        icon: '🖐️',
        text: `Your ${weakestFinger[0].replace('-', ' ')} needs practice. Try finger-specific exercises.`,
        priority: 'high',
      });
    }

    if (analysis.weakKeys.length > 0) {
      const chars = analysis.weakKeys.slice(0, 3).map(k => `"${k.char}"`).join(', ');
      tips.push({
        icon: '🎯',
        text: `Focus on keys: ${chars}. They have the highest error rate.`,
        priority: 'high',
      });
    }

    tips.push({ icon: '⚡', text: 'Aim for smooth, steady rhythm rather than bursts of speed.', priority: 'medium' });
    tips.push({ icon: '🛡️', text: 'Keep your wrists straight and elbows at 90 degrees.', priority: 'low' });
    tips.push({ icon: '🌙', text: 'Take a 5-minute break every 25 minutes of practice.', priority: 'low' });

    return tips;
  }
}
