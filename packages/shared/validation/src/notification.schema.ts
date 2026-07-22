import { z } from 'zod';
import { NotificationType } from '@typingmaster/types';

export const createNotificationSchema = z.object({
  userId: z.string().uuid(),
  type: z.nativeEnum(NotificationType),
  title: z.string().min(1).max(200),
  message: z.string().min(1).max(2000),
  data: z.record(z.unknown()).optional(),
});

export const updateNotificationPreferencesSchema = z.object({
  emailNotifications: z.boolean().optional(),
  pushNotifications: z.boolean().optional(),
  inAppNotifications: z.boolean().optional(),
  types: z
    .array(
      z.object({
        type: z.nativeEnum(NotificationType),
        email: z.boolean(),
        push: z.boolean(),
        inApp: z.boolean(),
      }),
    )
    .optional(),
});

export type CreateNotificationInput = z.infer<typeof createNotificationSchema>;
