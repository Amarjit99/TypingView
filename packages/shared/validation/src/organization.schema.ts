import { z } from 'zod';

export const createOrganizationSchema = z.object({
  name: z.string().min(2).max(200),
  slug: z
    .string()
    .min(2)
    .max(100)
    .regex(/^[a-z0-9-]+$/, 'Slug can only contain lowercase letters, numbers, and hyphens'),
  domain: z.string().max(255).optional(),
  logoUrl: z.string().url().max(500).optional(),
  website: z.string().url().max(500).optional(),
  description: z.string().min(10).max(2000),
  industry: z.string().max(100).optional(),
  size: z.string().max(50).optional(),
});

export const updateOrganizationSchema = createOrganizationSchema.partial().extend({
  isVerified: z.boolean().optional(),
  isActive: z.boolean().optional(),
  settings: z.object({
    maxTeachers: z.number().int().positive().optional(),
    maxStudents: z.number().int().positive().optional(),
    allowSocialLogin: z.boolean().optional(),
    requireMfa: z.boolean().optional(),
    sessionTimeout: z.number().int().positive().optional(),
    ipWhitelist: z.array(z.string()).optional(),
    features: z.record(z.boolean()).optional(),
  }).optional(),
});

export const inviteMemberSchema = z.object({
  email: z.string().email(),
  role: z.enum(['ADMIN', 'TEACHER', 'STUDENT']),
});

export const createAssignmentSchema = z.object({
  title: z.string().min(3).max(200),
  description: z.string().min(10).max(2000),
  courseId: z.string().uuid().optional(),
  lessonIds: z.array(z.string().uuid()).min(1),
  assignedTo: z.array(z.string().uuid()).min(1),
  dueDate: z.string().datetime().optional(),
  isRequired: z.boolean().default(false),
});

export type CreateOrganizationInput = z.infer<typeof createOrganizationSchema>;
export type InviteMemberInput = z.infer<typeof inviteMemberSchema>;
export type CreateAssignmentInput = z.infer<typeof createAssignmentSchema>;
