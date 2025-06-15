import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

export function createAchievement(data: any) {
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
      ...(game && { game: { contains: game, mode: 'insensitive' } }),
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
