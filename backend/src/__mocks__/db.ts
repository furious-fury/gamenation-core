// src/__tests__/__mocks__/db.ts
import { prismaMock } from './prisma';

// Mock database helper functions
const db = {
  // User operations
  findUserById: jest.fn((id: string) => 
    prismaMock.user.findUnique({ where: { id } })
  ),
  findUserByEmail: jest.fn((email: string) =>
    prismaMock.user.findUnique({ where: { email } })
  ),
  createUser: jest.fn((data: any) =>
    prismaMock.user.create({ data })
  ),
  updateUser: jest.fn((id: string, data: any) =>
    prismaMock.user.update({ where: { id }, data })
  ),
  deleteUser: jest.fn((id: string) =>
    prismaMock.user.delete({ where: { id } })
  ),

  // Achievement operations
  findAchievementById: jest.fn((id: string) =>
    prismaMock.achievement.findUnique({
      where: { id },
      include: { user: true, category: true, votes: true }
    })
  ),
  findAchievements: jest.fn((where = {}) =>
    prismaMock.achievement.findMany({
      where,
      include: { user: true, category: true, votes: true }
    })
  ),
  createAchievement: jest.fn((data: any) =>
    prismaMock.achievement.create({
      data,
      include: { user: true, category: true, votes: true }
    })
  ),
  updateAchievement: jest.fn((id: string, data: any) =>
    prismaMock.achievement.update({
      where: { id },
      data,
      include: { user: true, category: true, votes: true }
    })
  ),

  // Category operations
  findCategories: jest.fn(() =>
    prismaMock.achievementCategory.findMany()
  ),

  // Vote operations
  findVote: jest.fn((userId: string, achievementId: string) =>
    prismaMock.vote.findUnique({
      where: {
        userId_achievementId: { userId, achievementId }
      }
    })
  ),
  createVote: jest.fn((data: any) =>
    prismaMock.vote.create({ data })
  ),
  deleteVote: jest.fn((userId: string, achievementId: string) =>
    prismaMock.vote.delete({
      where: {
        userId_achievementId: { userId, achievementId }
      }
    })
  ),

  // Transaction support
  transaction: jest.fn((operations: any[]) =>
    prismaMock.$transaction(operations)
  ),
};

// Reset all mocks before each test
beforeEach(() => {
  Object.values(db).forEach((mock) => {
    if (typeof mock === 'function' && '_isMockFunction' in mock) {
      mock.mockClear();
    }
  });
});

export { db };