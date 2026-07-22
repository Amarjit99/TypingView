import { z } from 'zod';
import { LessonType, Difficulty } from '@typingmaster/types';

export const createLessonSchema = z.object({
  title: z.string().min(3).max(200),
  description: z.string().min(10).max(1000),
  type: z.nativeEnum(LessonType),
  difficulty: z.nativeEnum(Difficulty),
  content: z.string().min(1),
  estimatedDuration: z.number().positive().optional(),
  xpReward: z.number().int().nonnegative().default(25),
  coinReward: z.number().int().nonnegative().default(5),
  focusKeys: z.array(z.string().length(1)).max(10).optional(),
  focusFingers: z.array(z.string()).max(10).optional(),
  tags: z.array(z.string().max(50)).max(10).optional(),
  language: z.string().default('en'),
  source: z.string().max(500).optional(),
});

export const updateLessonSchema = createLessonSchema.partial().extend({
  isPublished: z.boolean().optional(),
  order: z.number().int().nonnegative().optional(),
});

export const lessonFiltersSchema = z.object({
  type: z.nativeEnum(LessonType).optional(),
  difficulty: z.nativeEnum(Difficulty).optional(),
  search: z.string().max(200).optional(),
  tag: z.string().max(50).optional(),
  focusKey: z.string().length(1).optional(),
});

export type CreateLessonInput = z.infer<typeof createLessonSchema>;
