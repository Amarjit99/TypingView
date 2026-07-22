import { FINGER_MAP, FINGER_NAMES } from './finger-map';

interface KeyStats {
  total: number;
  errors: number;
}

interface KeystrokeAnalyticsResult {
  weakKeys: { key: string; accuracy: number; frequency: number }[];
  strongKeys: { key: string; accuracy: number; frequency: number }[];
  fingerUsage: { finger: string; usagePercent: number; accuracy: number }[];
  avgWpm: number;
  avgAccuracy: number;
  totalSessions: number;
  totalTime: number;
  consistency: number;
}

const charToFinger = new Map<string, string>();
for (const [finger, chars] of Object.entries(FINGER_MAP)) {
  for (const ch of chars) {
    charToFinger.set(ch, finger);
  }
}

export async function computeKeystrokeAnalytics(
  userId: string,
  prisma: any,
): Promise<KeystrokeAnalyticsResult> {
  const results = await prisma.typingResult.findMany({
    where: { userId },
    orderBy: { completedAt: 'desc' },
    take: 100,
    select: {
      wpm: true,
      accuracy: true,
      timeSeconds: true,
      heatmapData: true,
      errors: true,
      completedAt: true,
    },
  });

  if (results.length === 0) {
    return {
      weakKeys: [],
      strongKeys: [],
      fingerUsage: [],
      avgWpm: 0,
      avgAccuracy: 0,
      totalSessions: 0,
      totalTime: 0,
      consistency: 0,
    };
  }

  const avgWpm = Math.round(results.reduce((s, r) => s + r.wpm, 0) / results.length);
  const avgAccuracy = Math.round((results.reduce((s, r) => s + r.accuracy, 0) / results.length) * 100) / 100;
  const totalSessions = results.length;
  const totalTime = results.reduce((s, r) => s + r.timeSeconds, 0);

  const wpmMean = results.reduce((s, r) => s + r.wpm, 0) / results.length;
  const variance = results.reduce((s, r) => s + Math.pow(r.wpm - wpmMean, 2), 0) / results.length;
  const stdDev = Math.sqrt(variance);
  const consistency = wpmMean > 0
    ? Math.round(Math.max(0, Math.min(100, (1 - stdDev / wpmMean) * 100)) * 100) / 100
    : 0;

  const keyStats = extractKeyStats(results);

  if (Object.keys(keyStats).length > 0) {
    return computeFromKeystrokeData(keyStats, avgWpm, avgAccuracy, totalSessions, totalTime, consistency);
  }

  return computeHeuristic(results, avgWpm, avgAccuracy, totalSessions, totalTime, consistency);
}

function extractKeyStats(results: any[]): Record<string, KeyStats> {
  const keyStats: Record<string, KeyStats> = {};

  for (const result of results) {
    const heatmap = result.heatmapData as any;
    if (heatmap?.keys && typeof heatmap.keys === 'object') {
      for (const [key, stats] of Object.entries<any>(heatmap.keys)) {
        if (!keyStats[key]) {
          keyStats[key] = { total: 0, errors: 0 };
        }
        keyStats[key].total += stats.count ?? 0;
        keyStats[key].errors += stats.errors ?? 0;
      }
    }
  }

  return keyStats;
}

function computeFromKeystrokeData(
  keyStats: Record<string, KeyStats>,
  avgWpm: number,
  avgAccuracy: number,
  totalSessions: number,
  totalTime: number,
  consistency: number,
): KeystrokeAnalyticsResult {
  const entries = Object.entries(keyStats).filter(([_, s]) => s.total > 0);
  const withAcc = entries.map(([key, s]) => ({
    key,
    accuracy: s.total > 0 ? ((s.total - s.errors) / s.total) * 100 : 100,
    frequency: s.total,
  }));

  const weakKeys = withAcc
    .filter((k) => k.accuracy < 80)
    .sort((a, b) => a.accuracy - b.accuracy)
    .slice(0, 10)
    .map((k) => ({ key: k.key, accuracy: Math.round(k.accuracy * 100) / 100, frequency: k.frequency }));

  const strongKeys = withAcc
    .filter((k) => k.accuracy >= 95)
    .sort((a, b) => b.accuracy - a.accuracy)
    .slice(0, 10)
    .map((k) => ({ key: k.key, accuracy: Math.round(k.accuracy * 100) / 100, frequency: k.frequency }));

  const totalAll = withAcc.reduce((s, k) => s + k.frequency, 0);

  const fingerTotals: Record<string, { count: number; errors: number }> = {};
  for (const { key, frequency, accuracy } of withAcc) {
    const finger = charToFinger.get(key) ?? 'unknown';
    if (!fingerTotals[finger]) {
      fingerTotals[finger] = { count: 0, errors: 0 };
    }
    fingerTotals[finger].count += frequency;
    fingerTotals[finger].errors += Math.round((frequency * (100 - accuracy)) / 100);
  }

  const fingerUsage = FINGER_NAMES.map((finger) => {
    const ft = fingerTotals[finger];
    if (!ft || totalAll === 0) {
      return { finger, usagePercent: 0, accuracy: 100 };
    }
    const usagePercent = Math.round((ft.count / totalAll) * 10000) / 100;
    const accuracy = ft.count > 0
      ? Math.round(((ft.count - ft.errors) / ft.count) * 10000) / 100
      : 100;
    return { finger, usagePercent, accuracy };
  });

  return { weakKeys, strongKeys, fingerUsage, avgWpm, avgAccuracy, totalSessions, totalTime, consistency };
}

function computeHeuristic(
  results: any[],
  avgWpm: number,
  avgAccuracy: number,
  totalSessions: number,
  totalTime: number,
  consistency: number,
): KeystrokeAnalyticsResult {
  const errorPatterns: Record<string, number> = {};

  for (const result of results) {
    const errors = result.errors as Array<{ expected?: string; typed?: string }> | undefined;
    if (!errors || !Array.isArray(errors)) continue;

    for (const err of errors) {
      const expected = (err.expected ?? '').toLowerCase();
      if (expected && /^[a-z0-9]$/.test(expected)) {
        errorPatterns[expected] = (errorPatterns[expected] ?? 0) + 1;
      }
    }
  }

  const commonPairs: [string, string][] = [
    ['i', 'e'], ['e', 'i'], ['o', 'a'], ['a', 'o'],
    ['r', 't'], ['t', 'r'], ['n', 'm'], ['m', 'n'],
    ['s', 'd'], ['d', 's'], ['f', 'g'], ['g', 'f'],
    ['b', 'v'], ['v', 'b'], ['c', 'x'], ['x', 'c'],
  ];

  const pairErrors: Record<string, number> = {};
  for (const result of results) {
    const errors = result.errors as Array<{ expected?: string; typed?: string }> | undefined;
    if (!errors || !Array.isArray(errors)) continue;

    for (const err of errors) {
      const expected = (err.expected ?? '').toLowerCase();
      const typed = (err.typed ?? '').toLowerCase();
      if (!expected || !typed) continue;
      for (const [a, b] of commonPairs) {
        if ((expected === a && typed === b) || (expected === b && typed === a)) {
          const key = [expected, typed].sort().join('/');
          pairErrors[key] = (pairErrors[key] ?? 0) + 1;
        }
      }
    }
  }

  const weakKeys = Object.entries(errorPatterns)
    .map(([key, freq]) => ({
      key,
      accuracy: Math.round(Math.max(0, 100 - (freq / (totalSessions * 3 + freq)) * 100) * 100) / 100,
      frequency: freq,
    }))
    .sort((a, b) => a.accuracy - b.accuracy)
    .slice(0, 10);

  const strongKeys: { key: string; accuracy: number; frequency: number }[] = [];

  const fingerTotals: Record<string, { count: number; errors: number }> = {};
  for (const [key, freq] of Object.entries(errorPatterns)) {
    const finger = charToFinger.get(key) ?? 'unknown';
    if (!fingerTotals[finger]) {
      fingerTotals[finger] = { count: 0, errors: 0 };
    }
    fingerTotals[finger].count += freq * 5;
    fingerTotals[finger].errors += freq;
  }

  const totalAll = Object.values(fingerTotals).reduce((s, f) => s + f.count, 0);
  const fingerUsage = FINGER_NAMES.map((finger) => {
    const ft = fingerTotals[finger];
    if (!ft || totalAll === 0) {
      return { finger, usagePercent: 0, accuracy: 100 };
    }
    const usagePercent = Math.round((ft.count / totalAll) * 10000) / 100;
    const accuracy = ft.count > 0
      ? Math.round(((ft.count - ft.errors) / ft.count) * 10000) / 100
      : 100;
    return { finger, usagePercent, accuracy };
  });

  return { weakKeys, strongKeys, fingerUsage, avgWpm, avgAccuracy, totalSessions, totalTime, consistency };
}
