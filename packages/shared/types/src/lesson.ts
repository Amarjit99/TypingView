import { LessonType, Difficulty } from './enums';

export interface Lesson {
  id: string;
  title: string;
  description: string;
  type: LessonType;
  difficulty: Difficulty;
  content: string;
  wordCount: number;
  charCount: number;
  estimatedDuration: number;
  xpReward: number;
  coinReward: number;
  focusKeys?: string[];
  focusFingers?: string[];
  tags: string[];
  isPublished: boolean;
  language: string;
  source?: string;
  order?: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface LessonProgress {
  id: string;
  userId: string;
  lessonId: string;
  lesson: Lesson;
  isCompleted: boolean;
  bestWpm: number;
  bestAccuracy: number;
  attempts: number;
  totalTimeSpent: number;
  lastAttemptAt: Date;
  completedAt?: Date;
}

export interface LessonAttempt {
  id: string;
  userId: string;
  lessonId: string;
  wpm: number;
  accuracy: number;
  timeSeconds: number;
  errors: number;
  xpEarned: number;
  coinsEarned: number;
  attemptedAt: Date;
}

export interface LessonFilters {
  type?: LessonType;
  difficulty?: Difficulty;
  search?: string;
  tag?: string;
  focusKey?: string;
}
