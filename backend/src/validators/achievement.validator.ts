import { z } from 'zod';

export const achievementSchema = z.object({
  title: z.string().min(3),
  description: z.string().min(10),
  game: z.string(),
  categoryId: z.string().uuid(),
  userId: z.string().uuid(),
});
