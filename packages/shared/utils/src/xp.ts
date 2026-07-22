const BASE_XP = 100;
const XP_MULTIPLIER = 1.5;

export function xpForLevel(level: number): number {
  return Math.floor(BASE_XP * Math.pow(XP_MULTIPLIER, level - 1));
}

export function totalXpForLevel(level: number): number {
  let total = 0;
  for (let i = 1; i <= level; i++) {
    total += xpForLevel(i);
  }
  return total;
}

export function calculateLevel(totalXp: number): number {
  let level = 1;
  while (totalXp >= totalXpForLevel(level)) {
    level++;
  }
  return level - 1;
}

export function xpProgress(totalXp: number): { currentLevel: number; nextLevelXp: number; currentXp: number; progress: number } {
  const currentLevel = calculateLevel(totalXp);
  const currentLevelXp = totalXpForLevel(currentLevel);
  const nextLevelXp = xpForLevel(currentLevel + 1);
  const xpInCurrentLevel = totalXp - currentLevelXp;
  return {
    currentLevel,
    nextLevelXp,
    currentXp: xpInCurrentLevel,
    progress: Math.min(100, Math.floor((xpInCurrentLevel / nextLevelXp) * 100)),
  };
}

export function calculateXpEarned(
  wpm: number,
  accuracy: number,
  difficulty: number,
  lessonTypeMultiplier: number = 1,
): number {
  const baseXp = 10;
  const wpmBonus = Math.floor(wpm * 0.5);
  const accuracyBonus = Math.floor((accuracy - 50) * 0.2);
  const difficultyMultiplier = 1 + (difficulty - 1) * 0.25;
  return Math.max(1, Math.floor((baseXp + wpmBonus + accuracyBonus) * difficultyMultiplier * lessonTypeMultiplier));
}

export function calculateCoinsEarned(xpEarned: number): number {
  return Math.max(1, Math.floor(xpEarned * 0.4));
}

export function calculateStreakBonus(streak: number): number {
  return 1 + Math.min(streak, 30) * 0.05;
}
