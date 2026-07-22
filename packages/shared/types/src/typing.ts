import { LessonType, Difficulty, KeyboardLayout, GameMode } from './enums';

export interface TypingResult {
  id: string;
  userId: string;
  lessonId?: string | null;
  wpm: number;
  rawWpm: number;
  accuracy: number;
  correctChars: number;
  incorrectChars: number;
  missedChars: number;
  totalChars: number;
  timeSeconds: number;
  wordsTyped: number;
  difficulty: Difficulty;
  lessonType: LessonType;
  keyboardLayout: KeyboardLayout;
  textLength: number;
  consistency: number;
  errors: TypingError[];
  heatmapData: HeatmapData;
  keyDurationData: KeyDurationData;
  xpEarned: number;
  coinsEarned: number;
  completedAt: Date;
}

export interface TypingError {
  expected: string;
  typed: string;
  position: number;
  timestamp: number;
  duration: number;
}

export interface HeatmapData {
  keys: Record<string, KeyStats>;
  handDistribution: {
    left: number;
    right: number;
  };
  fingerDistribution: Record<string, number>;
  rowDistribution: {
    top: number;
    home: number;
    bottom: number;
    number: number;
  };
}

export interface KeyStats {
  key: string;
  count: number;
  errors: number;
  accuracy: number;
  avgDuration: number;
  finger?: string;
  hand?: string;
  row?: number;
}

export interface KeyDurationData {
  averages: Record<string, number>;
  min: Record<string, number>;
  max: Record<string, number>;
}

export interface TypingSession {
  id: string;
  userId: string;
  text: string;
  textType: LessonType;
  startTime: number;
  endTime?: number;
  isCompleted: boolean;
  currentPosition: number;
  typedChars: string[];
  errors: number;
  totalKeystrokes: number;
}

export interface LiveTypingStats {
  wpm: number;
  rawWpm: number;
  accuracy: number;
  elapsed: number;
  progress: number;
  currentKey: string;
  errors: number;
  charsTyped: number;
}

export interface TypingText {
  id: string;
  content: string;
  type: LessonType;
  difficulty: Difficulty;
  language: string;
  wordCount: number;
  charCount: number;
  source?: string;
  tags: string[];
}

export interface TypingTestConfig {
  mode: GameMode;
  duration?: number;
  wordCount?: number;
  difficulty?: Difficulty;
  language?: string;
  includePunctuation?: boolean;
  includeNumbers?: boolean;
  quoteId?: string;
  storyId?: string;
}

export interface WeakKey {
  key: string;
  accuracy: number;
  avgWpm: number;
  frequency: number;
  finger: string;
  hand: string;
  trend: 'improving' | 'declining' | 'stable';
}

export interface WeakFinger {
  finger: string;
  hand: string;
  accuracy: number;
  avgWpm: number;
  weaknessScore: number;
}
