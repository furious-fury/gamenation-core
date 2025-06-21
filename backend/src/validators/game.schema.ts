import { z } from 'zod';

// Common schema for game data validation
export const gameSchema = z.object({
  title: z.string().min(1, 'Title is required').max(100, 'Title is too long'),
  slug: z.string()
    .min(1, 'Slug is required')
    .max(100, 'Slug is too long')
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/, 
      'Slug must be lowercase with hyphens (e.g., my-awesome-game)'
    ),
  description: z.string().min(1, 'Description is required').max(2000, 'Description is too long'),
  bannerImageUrl: z.string().url('Invalid banner image URL').optional(),
  iconUrl: z.string().url('Invalid icon URL').optional(),
  genre: z.string().min(1, 'Genre is required').max(50, 'Genre is too long'),
  platform: z.string().min(1, 'Platform is required').max(50, 'Platform name is too long'),
  developer: z.string().min(1, 'Developer is required').max(100, 'Developer name is too long'),
  publisher: z.string().min(1, 'Publisher is required').max(100, 'Publisher name is too long'),
  releaseYear: z.number()
    .int('Release year must be an integer')
    .min(1970, 'Release year must be 1970 or later')
    .max(new Date().getFullYear() + 2, 'Release year cannot be in the distant future'),
  isActive: z.boolean().optional().default(true),
});

// Type for TypeScript type checking
export type GameInput = z.infer<typeof gameSchema>;
