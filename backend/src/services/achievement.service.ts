import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

export function createAchievement(data: any) {
  return prisma.achievement.create({ 
    data,
    include: {
      category: true,
      user: true,
    }
  });
}

export function getAchievementById(id: string) {
  return prisma.achievement.findUnique({ 
    where: { id },
    include: {
      category: true,
      user: true,
      votes: true,
    }
  });
}

export function listAchievements() {
  return prisma.achievement.findMany({ 
    orderBy: { createdAt: 'desc' },
    include: {
      category: true,
      user: true,
      votes: true,
    }
  });
}
