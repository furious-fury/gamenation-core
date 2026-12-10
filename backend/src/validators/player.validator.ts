import { z } from 'zod';

// Profile update body. Every field except socials is a User column; socials
// are stored in the Social table, one row per platform. An empty string
// removes that platform's link.
export const playerUpdateSchema = z.object({
  displayName: z.string().min(2).max(30).optional(),
  bio: z.string().max(500).optional(),
  avatar: z.string().url('Invalid avatar URL').optional(),
  socials: z.object({
    twitter: z.string().url('Invalid Twitter URL').optional().or(z.literal('')),
    twitch: z.string().url('Invalid Twitch URL').optional().or(z.literal('')),
    youtube: z.string().url('Invalid YouTube URL').optional().or(z.literal('')),
    discord: z.string().optional(),
  }).optional(),
  // Admin-only fields: the controllers drop them for non-admins. There is no
  // role field: roles change only through PUT /admin/users/:id/role.
  status: z.enum(['ACTIVE', 'SUSPENDED', 'BANNED']).optional(),
  fullName: z.string().optional(),
});
