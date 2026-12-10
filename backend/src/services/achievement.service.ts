import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { achievementSchema } from '../validators/achievement.validator';

export function createAchievement(data: z.infer<typeof achievementSchema> & { userId: string }) {
  return prisma.achievement.create({ 
    data: {
      ...data,
      status: 'PENDING' // All new achievements start as pending
    },
    include: {
      category: true,
      user: {
        select: { id: true, username: true, email: true }
      },
    }
  });
}

export function getAchievementById(id: string) {
  return prisma.achievement.findUnique({ 
    where: { 
      id,
      status: 'APPROVED' // Only show approved achievements to public
    },
    include: {
      category: true,
      user: {
        select: { id: true, username: true, email: true }
      },
      votes: {
        include: {
          user: {
            select: { username: true }
          }
        }
      },
    }
  });
}

export function listAchievements(filters: {
  game?: string;
  categoryId?: string;
  userId?: string;
  status?: 'PENDING' | 'APPROVED' | 'REJECTED';
} = {}) {
  const { game, categoryId, userId, status = 'APPROVED' } = filters;
  
  return prisma.achievement.findMany({ 
    where: {
      status,
      // `game` is a relation to the Game model, not a scalar string — filter by
      // the related game's title rather than a (type-invalid) top-level contains.
      ...(game && { game: { title: { contains: game, mode: 'insensitive' } } }),
      ...(categoryId && { categoryId }),
      ...(userId && { userId })
    },
    orderBy: { createdAt: 'desc' },
    include: {
      category: true,
      user: {
        select: { id: true, username: true, email: true }
      },
      _count: {
        select: { votes: true }
      }
    }
  });
}
