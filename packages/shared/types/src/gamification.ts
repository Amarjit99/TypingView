import { AchievementCategory, BadgeRarity, ChallengeType } from './enums';

export interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: string;
  category: AchievementCategory;
  xpReward: number;
  coinReward: number;
  criteria: AchievementCriteria;
  rarity: BadgeRarity;
  hidden: boolean;
  order: number;
}

export interface AchievementCriteria {
  type: string;
  condition: string;
  value: number;
}

export interface UserAchievement {
  id: string;
  userId: string;
  achievementId: string;
  achievement: Achievement;
  unlockedAt: Date;
  progress: number;
  isCompleted: boolean;
}

export interface Badge {
  id: string;
  name: string;
  description: string;
  imageUrl: string;
  rarity: BadgeRarity;
  criteria: Record<string, unknown>;
}

export interface UserBadge {
  id: string;
  userId: string;
  badgeId: string;
  badge: Badge;
  unlockedAt: Date;
}

export interface Level {
  level: number;
  xpRequired: number;
  totalXpRequired: number;
  title: string;
  rewards: LevelReward[];
}

export interface LevelReward {
  type: 'coins' | 'badge' | 'title' | 'item';
  value: string | number;
}

export interface Rank {
  id: string;
  name: string;
  icon: string;
  minLevel: number;
  minXp: number;
  minWpm?: number;
  order: number;
}

export interface Title {
  id: string;
  name: string;
  description: string;
  howToObtain: string;
  isLimited: boolean;
}

export interface DailyChallenge {
  id: string;
  type: ChallengeType;
  title: string;
  description: string;
  goal: ChallengeGoal;
  rewards: ChallengeReward;
  expiresAt: Date;
  isActive: boolean;
}

export interface ChallengeGoal {
  type: 'wpm' | 'accuracy' | 'lessons' | 'words' | 'time' | 'streak';
  target: number;
}

export interface ChallengeReward {
  xp: number;
  coins: number;
  badgeId?: string;
}

export interface UserChallenge {
  id: string;
  userId: string;
  challengeId: string;
  progress: number;
  isCompleted: boolean;
  completedAt?: Date;
  claimedAt?: Date;
}

export interface SpinWheelReward {
  type: 'xp' | 'coins' | 'badge' | 'title' | 'boost' | 'nothing';
  value: number | string;
  label: string;
  weight: number;
}

export interface UserStreak {
  userId: string;
  currentStreak: number;
  longestStreak: number;
  lastActivityDate: Date;
  streakHistory: StreakDay[];
}

export interface StreakDay {
  date: string;
  completed: boolean;
  xpEarned: number;
}

export interface Quest {
  id: string;
  title: string;
  description: string;
  objectives: QuestObjective[];
  rewards: ChallengeReward;
  timeLimit?: number;
  isDaily: boolean;
  isWeekly: boolean;
}

export interface QuestObjective {
  type: string;
  target: number;
  current: number;
  description: string;
}

export interface Mission {
  id: string;
  title: string;
  description: string;
  chapter: number;
  stage: number;
  objectives: QuestObjective[];
  rewards: ChallengeReward;
  isCompleted: boolean;
  story?: string;
}
