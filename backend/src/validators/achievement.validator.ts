import { z } from 'zod';

export const achievementSchema = z.object({
  title: z.string().min(3, { message: "Title must be at least 3 characters long" }),
  description: z.string().min(10, { message: "Description must be at least 10 characters long" }),
  gameId: z.string().uuid({ message: "A valid game ID is required" }),
  categoryId: z.string().uuid({ message: "A valid category ID is required" }),
  userId: z.string().uuid({ message: "A valid user ID is required" }),
});
