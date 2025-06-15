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

export function listAchievements() {
  return prisma.achievement.findMany({ 
    where: {
      status: 'APPROVED' // Only show approved achievements in public list
    },
    orderBy: { createdAt: 'desc' },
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
