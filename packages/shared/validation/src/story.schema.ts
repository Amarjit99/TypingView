import { z } from 'zod';

export const createStorySchema = z.object({
  title: z.string().min(3).max(200),
  description: z.string().min(10).max(2000),
  genre: z.string().min(1).max(50),
  coverImageUrl: z.string().url().max(500).optional(),
  author: z.string().min(1).max(100).default('TypingMaster AI'),
  difficulty: z.string().default('intermediate'),
  tags: z.array(z.string().max(50)).max(20).optional(),
});

export const createChapterSchema = z.object({
  title: z.string().min(3).max(200),
  content: z.string().min(100),
  chapterNumber: z.number().int().positive(),
  xpReward: z.number().int().nonnegative().default(100),
  coinReward: z.number().int().nonnegative().default(20),
  requiredAccuracy: z.number().min(0).max(100).optional(),
  requiredWpm: z.number().min(0).optional(),
  summary: z.string().max(500).optional(),
  characters: z.array(z.string()).optional(),
  locations: z.array(z.string()).optional(),
});

export type CreateStoryInput = z.infer<typeof createStorySchema>;
export type CreateChapterInput = z.infer<typeof createChapterSchema>;
