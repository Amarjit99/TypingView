import { z } from 'zod';
import { Difficulty } from '@typingmaster/types';

export const createCourseSchema = z.object({
  title: z.string().min(3).max(200),
  description: z.string().min(10).max(2000),
  difficulty: z.nativeEnum(Difficulty),
  category: z.string().min(1).max(100),
  thumbnailUrl: z.string().url().max(500).optional(),
  estimatedHours: z.number().positive(),
  tags: z.array(z.string().max(50)).max(20).default([]),
  prerequisites: z.array(z.string().max(200)).max(10).optional(),
  learningObjectives: z.array(z.string().min(10).max(500)).min(1).max(20),
});

export const updateCourseSchema = createCourseSchema.partial().extend({
  totalLessons: z.number().int().nonnegative().optional(),
  isPublished: z.boolean().optional(),
  order: z.number().int().nonnegative().optional(),
});

export const createCourseLessonSchema = z.object({
  title: z.string().min(3).max(200),
  description: z.string().min(10).max(1000),
  order: z.number().int().nonnegative(),
  difficulty: z.nativeEnum(Difficulty),
  content: z.object({
    instruction: z.string().optional(),
    text: z.string().min(1),
    focusKeys: z.array(z.string().length(1)).optional(),
    warmupText: z.string().optional(),
    tips: z.array(z.string()).optional(),
    practiceWords: z.array(z.string()).optional(),
  }),
  xpReward: z.number().int().nonnegative().default(50),
  coinReward: z.number().int().nonnegative().default(10),
  requiredAccuracy: z.number().min(0).max(100).default(80),
  requiredWpm: z.number().min(0).default(20),
});

export type CreateCourseInput = z.infer<typeof createCourseSchema>;
export type CreateCourseLessonInput = z.infer<typeof createCourseLessonSchema>;
