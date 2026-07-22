import { z } from 'zod';
import { MatchType } from '@typingmaster/types';

export const createMatchSchema = z.object({
  type: z.nativeEnum(MatchType),
  maxPlayers: z.number().int().min(2).max(8).default(4),
  duration: z.number().int().positive().default(30),
  minWpm: z.number().min(0).optional(),
  maxWpm: z.number().min(0).optional(),
  title: z.string().max(100).optional(),
});

export const joinMatchSchema = z.object({
  matchId: z.string().uuid(),
  password: z.string().optional(),
});

export const createPrivateMatchSchema = z.object({
  maxPlayers: z.number().int().min(2).max(8).default(4),
  duration: z.number().int().positive().default(30),
  roomCode: z.string().length(6).optional(),
});

export const matchActionSchema = z.object({
  matchId: z.string().uuid(),
  action: z.enum(['ready', 'start', 'leave', 'kick']),
  targetUserId: z.string().uuid().optional(),
});

export const submitMatchResultSchema = z.object({
  matchId: z.string().uuid(),
  wpm: z.number().min(0).max(300),
  accuracy: z.number().min(0).max(100),
  progress: z.number().min(0).max(100),
  errors: z.number().int().nonnegative(),
});

export const createTournamentSchema = z.object({
  name: z.string().min(3).max(100),
  description: z.string().min(10).max(2000),
  maxPlayers: z.number().int().positive().max(128),
  minWpm: z.number().min(0).optional(),
  startDate: z.string().datetime(),
  endDate: z.string().datetime(),
  registrationEndDate: z.string().datetime(),
  prize: z.object({
    xp: z.number().int().nonnegative().default(1000),
    coins: z.number().int().nonnegative().default(500),
    badgeId: z.string().uuid().optional(),
    titleId: z.string().uuid().optional(),
    cashPrize: z.number().nonnegative().optional(),
  }),
  rules: z.array(z.object({
    key: z.string(),
    value: z.string(),
    description: z.string(),
  })).optional(),
});

export type CreateMatchInput = z.infer<typeof createMatchSchema>;
export type CreateTournamentInput = z.infer<typeof createTournamentSchema>;
