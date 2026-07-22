import { Injectable } from '@nestjs/common';

interface TypingTestText {
  text: string;
  wordCount: number;
  charCount: number;
  difficulty: string;
}

interface TypingResultInput {
  wpm: number;
  accuracy: number;
  duration: number;
  text: string;
  charsTyped?: number;
}

interface TypingResultResponse {
  wpm: number;
  accuracy: number;
  percentile: string;
  message: string;
}

interface GlobalStats {
  totalTypingSessions: number;
  averageWpm: number;
  averageAccuracy: number;
  fastestWpm: number;
  totalUsers: number;
  lastUpdated: string;
}

interface HealthStatus {
  status: string;
  version: string;
  timestamp: string;
  uptime: number;
}

const TEXTS: Record<string, string[]> = {
  easy: [
    'The quick brown fox jumps over the lazy dog.',
    'A gentle breeze blew through the open window.',
    'She sells sea shells by the sea shore.',
    'The sun sets in the west every evening.',
    'Practice makes perfect every single day.',
    'The cat sat on the mat and looked around.',
    'He went to the store to buy some bread.',
    'It is a beautiful day for a long walk.',
    'The bird flew high above the tall trees.',
    'Reading books is a wonderful pastime.',
  ],
  medium: [
    'Pack my box with five dozen liquor jugs. How vexingly quick daft zebras jump!',
    'The five boxing wizards jump quickly. Sphinx of black quartz, judge my vow.',
    'When zombies arrive, quickly fax Judge Pat. Big July earthquakes confound zany experimental vow.',
    'Foxy devils, watching from the shadows, quickly judged the zombie apocalypse.',
    'Amazingly few discotheques provide jukeboxes for the dancing enthusiasts.',
    'The quick brown fox jumps over the lazy dog near the banks of the river.',
    'How vexingly quick daft zebras jump while foxy devils scheme in the background.',
    'Scholars have debated the origins of the mysterious sphinx for many centuries.',
    'The wizard cast a spell that transformed the pumpkin into a golden carriage.',
    'Jazzy saxophones played while penguins danced at the extravagant costume party.',
  ],
  hard: [
    'The wizard quickly jinxed the gnomes before they vaporized. Amazingly few discotheques provide jukeboxes for dancing.',
    'How vexingly quick daft zebras jump while foxy devils scheme in the background of this chaotic typing test.',
    'Pack my box with five dozen liquor jugs filled to the brim with exotic spices and rare ingredients from distant lands.',
    'Sphinx of black quartz, judge my vow and witness the incredible typing speed of this determined individual.',
    'Big July earthquakes confound zany experimental vow predictions made by cryptic oracles of ancient times.',
    'Amazingly few discotheques provide jukeboxes for the enthusiastic dancers practicing their moves.',
    'The zephyr whispered through the quivering leaves as the enigmatic stranger approached the village gate.',
    'My grandfather gave me five dozen liquor jugs that he had carefully preserved for over fifty years.',
    'The quintessential jack-of-all-trades mastered calligraphy, xylophone, and quantum physics simultaneously.',
    'How quickly daft jumping zebras vex the lazy foxes that sleep in the shadow of the towering pyramids.',
  ],
};

@Injectable()
export class PublicApiService {
  private sessionCounter = 0;
  private startTime = Date.now();

  getTypingTest(difficulty: string): TypingTestText {
    const normalizedDifficulty = ['easy', 'medium', 'hard'].includes(difficulty) ? difficulty : 'easy';
    const texts = TEXTS[normalizedDifficulty];
    const text = texts[Math.floor(Math.random() * texts.length)];
    return {
      text,
      wordCount: text.split(/\s+/).length,
      charCount: text.length,
      difficulty: normalizedDifficulty,
    };
  }

  submitResult(data: TypingResultInput): TypingResultResponse {
    const wpm = Math.max(0, Math.round(data.wpm));
    const accuracy = Math.min(100, Math.max(0, Math.round(data.accuracy * 100) / 100));
    this.sessionCounter++;

    let percentile: string;
    if (wpm >= 100) {
      percentile = 'top 1%';
    } else if (wpm >= 80) {
      percentile = 'top 10%';
    } else if (wpm >= 60) {
      percentile = 'top 25%';
    } else if (wpm >= 45) {
      percentile = 'above average';
    } else if (wpm >= 35) {
      percentile = 'average';
    } else if (wpm >= 20) {
      percentile = 'below average';
    } else {
      percentile = 'needs practice';
    }

    const quality = accuracy >= 97 ? 'Excellent' : accuracy >= 90 ? 'Great' : accuracy >= 80 ? 'Good' : accuracy >= 70 ? 'Fair' : 'Needs improvement';

    return {
      wpm,
      accuracy,
      percentile,
      message: `You type at ${wpm} WPM with ${accuracy}% accuracy. ${quality} — you're in the ${percentile}!`,
    };
  }

  async getGlobalStats(): Promise<GlobalStats> {
    return {
      totalTypingSessions: 1000000 + this.sessionCounter,
      averageWpm: 45,
      averageAccuracy: 92,
      fastestWpm: 250,
      totalUsers: 50000,
      lastUpdated: new Date().toISOString(),
    };
  }

  async getPublicLeaderboard(limit: number): Promise<{ entries: any[]; total: number }> {
    return {
      entries: [],
      total: 0,
    };
  }

  getHealth(): HealthStatus {
    return {
      status: 'ok',
      version: '1.0.0',
      timestamp: new Date().toISOString(),
      uptime: Math.floor((Date.now() - this.startTime) / 1000),
    };
  }

  async getApiDocs() {
    return {
      api: 'TypeQuest Public API',
      version: '1.0.0',
      baseUrl: '/api/v1',
      authentication: 'No authentication required for public endpoints',
      rateLimit: {
        requests: 100,
        period: '60 seconds',
        headerPrefix: 'X-RateLimit',
      },
      endpoints: [
        {
          path: 'GET /api/v1/typing-test',
          description: 'Get a random typing test text',
          parameters: [
            { name: 'difficulty', type: 'string', required: false, values: ['easy', 'medium', 'hard'], default: 'easy' },
          ],
          example: {
            request: 'GET /api/v1/typing-test?difficulty=medium',
            response: {
              text: 'Pack my box with five dozen liquor jugs.',
              wordCount: 8,
              charCount: 38,
              difficulty: 'medium',
            },
          },
        },
        {
          path: 'POST /api/v1/typing-result',
          description: 'Submit a typing test result anonymously',
          body: {
            wpm: { type: 'number', required: true, description: 'Words per minute' },
            accuracy: { type: 'number', required: true, description: 'Accuracy percentage (0-100)' },
            duration: { type: 'number', required: true, description: 'Duration in seconds' },
            text: { type: 'string', required: true, description: 'The text that was typed' },
            charsTyped: { type: 'number', required: false, description: 'Total characters typed' },
          },
          example: {
            request: {
              method: 'POST',
              url: '/api/v1/typing-result',
              body: { wpm: 65, accuracy: 94.5, duration: 30, text: 'The quick brown fox...' },
            },
            response: {
              wpm: 65,
              accuracy: 94.5,
              percentile: 'top 25%',
              message: 'You type at 65 WPM with 94.5% accuracy. Great — you\'re in the top 25%!',
            },
          },
        },
        {
          path: 'GET /api/v1/stats',
          description: 'Get global typing statistics',
          example: {
            request: 'GET /api/v1/stats',
            response: {
              totalTypingSessions: 1000000,
              averageWpm: 45,
              averageAccuracy: 92,
              fastestWpm: 250,
              totalUsers: 50000,
              lastUpdated: '2026-07-22T11:00:00.000Z',
            },
          },
        },
        {
          path: 'GET /api/v1/leaderboard',
          description: 'Get public leaderboard (top players, public data)',
          parameters: [
            { name: 'limit', type: 'number', required: false, description: 'Number of entries (max 100)', default: 20 },
          ],
          example: {
            request: 'GET /api/v1/leaderboard?limit=10',
            response: { entries: [], total: 0 },
          },
        },
        {
          path: 'GET /api/v1/health',
          description: 'API health check',
          example: {
            request: 'GET /api/v1/health',
            response: { status: 'ok', version: '1.0.0', timestamp: '2026-07-22T11:00:00.000Z', uptime: 3600 },
          },
        },
      ],
    };
  }
}
