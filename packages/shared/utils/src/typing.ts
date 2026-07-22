const FINGER_MAP: Record<string, string> = {
  q: 'pinky', w: 'ring', e: 'middle', r: 'index', t: 'index',
  y: 'index', u: 'index', i: 'middle', o: 'ring', p: 'pinky',
  a: 'pinky', s: 'ring', d: 'middle', f: 'index', g: 'index',
  h: 'index', j: 'index', k: 'middle', l: 'ring',
  z: 'pinky', x: 'ring', c: 'middle', v: 'index', b: 'index',
  n: 'index', m: 'index',
};

const HAND_MAP: Record<string, 'left' | 'right'> = {
  q: 'left', w: 'left', e: 'left', r: 'left', t: 'left',
  y: 'right', u: 'right', i: 'right', o: 'right', p: 'right',
  a: 'left', s: 'left', d: 'left', f: 'left', g: 'left',
  h: 'right', j: 'right', k: 'right', l: 'right',
  z: 'left', x: 'left', c: 'left', v: 'left', b: 'left',
  n: 'right', m: 'right',
};

export function getFinger(key: string): string {
  const lower = key.toLowerCase();
  return FINGER_MAP[lower] || 'unknown';
}

export function getHand(key: string): 'left' | 'right' {
  const lower = key.toLowerCase();
  return HAND_MAP[lower] || 'left';
}

export function getRow(key: string): number {
  const rows: Record<string, number> = {
    q: 1, w: 1, e: 1, r: 1, t: 1, y: 1, u: 1, i: 1, o: 1, p: 1,
    a: 2, s: 2, d: 2, f: 2, g: 2, h: 2, j: 2, k: 2, l: 2,
    z: 3, x: 3, c: 3, v: 3, b: 3, n: 3, m: 3,
  };
  return rows[key.toLowerCase()] || 0;
}

export function calculateWpm(chars: number, timeSeconds: number): number {
  if (timeSeconds <= 0) return 0;
  const minutes = timeSeconds / 60;
  const words = chars / 5;
  return Math.round(words / minutes);
}

export function calculateAccuracy(correct: number, total: number): number {
  if (total <= 0) return 100;
  return Math.round((correct / total) * 10000) / 100;
}

export function calculateConsistency(splits: number[]): number {
  if (splits.length === 0) return 100;
  const mean = splits.reduce((a, b) => a + b, 0) / splits.length;
  const variance = splits.reduce((sum, val) => sum + (val - mean) ** 2, 0) / splits.length;
  const stdDev = Math.sqrt(variance);
  const cv = mean > 0 ? (stdDev / mean) * 100 : 0;
  return Math.max(0, Math.min(100, Math.round(100 - cv)));
}

export function getDifficultyMultiplier(difficulty: string): number {
  const multipliers: Record<string, number> = {
    BEGINNER: 0.5,
    EASY: 0.75,
    MEDIUM: 1.0,
    HARD: 1.5,
    EXPERT: 2.0,
    MASTER: 3.0,
  };
  return multipliers[difficulty] || 1.0;
}
