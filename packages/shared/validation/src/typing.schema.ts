import { z } from 'zod';
import { LessonType, Difficulty, GameMode } from '@typingmaster/types';

export const typingErrorSchema = z.object({
  expected: z.string().length(1),
  typed: z.string().length(1),
  position: z.number().int().nonnegative(),
  timestamp: z.number(),
  duration: z.number().nonnegative(),
});

export const heatmapDataSchema = z.object({
  keys: z.record(z.object({
    key: z.string(),
    count: z.number(),
    errors: z.number(),
    accuracy: z.number(),
    avgDuration: z.number(),
  })),
  handDistribution: z.object({
    left: z.number(),
    right: z.number(),
  }),
  fingerDistribution: z.record(z.number()),
  rowDistribution: z.object({
    top: z.number(),
    home: z.number(),
    bottom: z.number(),
    number: z.number(),
  }),
});

export const keyDurationSchema = z.object({
  averages: z.record(z.number()),
  min: z.record(z.number()),
  max: z.record(z.number()),
});

export const submitTypingResultSchema = z.object({
  lessonId: z.string().uuid().optional(),
  wpm: z.number().min(0).max(300),
  rawWpm: z.number().min(0).max(300),
  accuracy: z.number().min(0).max(100),
  correctChars: z.number().int().nonnegative(),
  incorrectChars: z.number().int().nonnegative(),
  missedChars: z.number().int().nonnegative(),
  totalChars: z.number().int().nonnegative(),
  timeSeconds: z.number().positive(),
  wordsTyped: z.number().int().nonnegative(),
  difficulty: z.nativeEnum(Difficulty),
  lessonType: z.nativeEnum(LessonType),
  textLength: z.number().int().nonnegative(),
  consistency: z.number().min(0).max(100),
  errors: z.array(typingErrorSchema),
  heatmapData: heatmapDataSchema,
  keyDurationData: keyDurationSchema,
});

export const typingTestConfigSchema = z.object({
  mode: z.nativeEnum(GameMode),
  duration: z.number().int().positive().optional(),
  wordCount: z.number().int().positive().optional(),
  difficulty: z.nativeEnum(Difficulty).optional(),
  language: z.string().optional(),
  includePunctuation: z.boolean().optional(),
  includeNumbers: z.boolean().optional(),
  quoteId: z.string().uuid().optional(),
  storyId: z.string().uuid().optional(),
});

export const typingSessionSchema = z.object({
  text: z.string().min(1),
  textType: z.nativeEnum(LessonType),
});

export type SubmitTypingResultInput = z.infer<typeof submitTypingResultSchema>;
export type TypingTestConfigInput = z.infer<typeof typingTestConfigSchema>;
