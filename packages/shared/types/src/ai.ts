import { Difficulty } from './enums';

export interface AICoachMessage {
  id: string;
  role: 'assistant' | 'user' | 'system';
  content: string;
  timestamp: Date;
  type?: 'tip' | 'encouragement' | 'analysis' | 'suggestion' | 'question';
}

export interface AICoachSession {
  id: string;
  userId: string;
  messages: AICoachMessage[];
  context: AICoachContext;
  startedAt: Date;
  lastActivityAt: Date;
}

export interface AICoachContext {
  recentResults: RecentResult[];
  weakKeys: string[];
  weakFingers: string[];
  currentLevel: number;
  currentStreak: number;
  totalLessons: number;
  averageWpm: number;
  averageAccuracy: number;
  recentTrend: 'improving' | 'declining' | 'plateau';
  goals: UserGoal[];
}

export interface RecentResult {
  wpm: number;
  accuracy: number;
  lessonType: string;
  completedAt: Date;
}

export interface UserGoal {
  id: string;
  title: string;
  target: Record<string, number>;
  deadline?: Date;
  isActive: boolean;
}

export interface AILessonGeneratorRequest {
  difficulty: Difficulty;
  focusKeys?: string[];
  focusFingers?: string[];
  lessonType: string;
  targetWpm?: number;
  targetAccuracy?: number;
  length?: 'short' | 'medium' | 'long';
  topic?: string;
  language?: string;
}

export interface AILessonGeneratorResponse {
  title: string;
  content: string;
  description: string;
  difficulty: Difficulty;
  focusKeys: string[];
  estimatedDuration: number;
  wordCount: number;
}

export interface AIErrorDetectionResult {
  errorPatterns: ErrorPattern[];
  commonMistakes: CommonMistake[];
  recommendations: string[];
}

export interface ErrorPattern {
  pattern: string;
  frequency: number;
  affectedKeys: string[];
  description: string;
  drill: string;
}

export interface CommonMistake {
  expected: string;
  typed: string;
  keys: string[];
  count: number;
  tip: string;
}

export interface AIRecommendation {
  id: string;
  type: 'lesson' | 'practice' | 'course' | 'challenge' | 'rest';
  title: string;
  description: string;
  reason: string;
  priority: number;
  estimatedImpact: 'high' | 'medium' | 'low';
  actionLink?: string;
}

export interface AIPersonalizedRoadmap {
  userId: string;
  currentLevel: number;
  currentWpm: number;
  currentAccuracy: number;
  shortTermGoals: AIRecommendation[];
  mediumTermGoals: AIRecommendation[];
  longTermGoals: AIRecommendation[];
  estimatedTimeToNextLevel: string;
  focusAreas: string[];
  milestones: AIMilestone[];
}

export interface AIMilestone {
  title: string;
  target: string;
  estimatedTime: string;
  isReached: boolean;
}

export interface AIDailyPlan {
  date: string;
  warmup: AIRecommendation;
  mainLesson: AIRecommendation;
  practice: AIRecommendation[];
  challenge: AIRecommendation;
  cooldown: AIRecommendation;
  totalEstimatedTime: number;
  dailyGoal: string;
}

export interface AIProgressPrediction {
  predictedWpm: number;
  predictedAccuracy: number;
  confidence: number;
  timeToTargetWpm: string;
  timeToTargetAccuracy: string;
  plateauRisk: 'low' | 'medium' | 'high';
  recommendedActions: string[];
}
