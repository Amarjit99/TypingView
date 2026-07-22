import { z } from 'zod';

export const paginationSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  sort: z.string().optional(),
  order: z.enum(['asc', 'desc']).default('desc'),
});

export const dateRangeSchema = z.object({
  start: z.string().datetime().optional(),
  end: z.string().datetime().optional(),
});

export const searchSchema = z.object({
  q: z.string().min(1).max(200),
  fields: z.array(z.string()).optional(),
});

export const idParamSchema = z.object({
  id: z.string().uuid(),
});

export const idsBodySchema = z.object({
  ids: z.array(z.string().uuid()).min(1).max(100),
});

export const slugParamSchema = z.object({
  slug: z.string().min(1).max(200),
});
