import { z } from 'zod';
import { KeyboardLayout } from '@typingmaster/types';

export const updateUserSchema = z.object({
  displayName: z.string().max(100).optional(),
  avatarUrl: z.string().url().max(500).optional().nullable(),
  bio: z.string().max(500).optional().nullable(),
  keyboardLayout: z.nativeEnum(KeyboardLayout).optional(),
});

export const updateSettingsSchema = z.object({
  keyboardLayout: z.nativeEnum(KeyboardLayout).optional(),
  theme: z.enum(['light', 'dark', 'system']).optional(),
  fontSize: z.number().int().min(10).max(40).optional(),
  fontFamily: z.string().optional(),
  soundEnabled: z.boolean().optional(),
  soundVolume: z.number().min(0).max(100).optional(),
  showTimer: z.boolean().optional(),
  showWpm: z.boolean().optional(),
  showAccuracy: z.boolean().optional(),
  showLiveWpm: z.boolean().optional(),
  showHeatmap: z.boolean().optional(),
  focusMode: z.boolean().optional(),
  language: z.string().max(10).optional(),
  reducedMotion: z.boolean().optional(),
  highContrast: z.boolean().optional(),
});

export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type UpdateSettingsInput = z.infer<typeof updateSettingsSchema>;
