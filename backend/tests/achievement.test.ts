import request from 'supertest';
import { app } from '../src/app';
import { PrismaClient } from '@prisma/client';
import { beforeAll, afterAll, describe, it, expect } from '@jest/globals';

const prisma = new PrismaClient();

describe('Achievement Routes', () => {
  let testUser: any;
  let testCategory: any;

  beforeAll(async () => {
    try {
      console.log('Setting up test data...');
      
      // Create unique test user for achievement tests
      testUser = await prisma.user.upsert({
        where: { email: 'achievement-test@example.com' },
        update: {},
        create: {
          email: 'achievement-test@example.com',
          username: 'achievement-testuser',
          password: 'hashedpassword',
        }
      });

      // Create or find test category
      testCategory = await prisma.achievementCategory.upsert({
        where: { name: 'Most Kills' },
        update: {},
        create: {
          name: 'Most Kills'
        }
      });
      
      console.log('Test data setup complete');
    } catch (error) {
      console.error('Failed to setup test data:', error);
      throw error;
    }
  }, 30000); // 30 second timeout

  afterAll(async () => {
    try {
      // Clean up test data created by this test suite
      await prisma.achievement.deleteMany({
        where: { userId: testUser?.id }
      });
      await prisma.user.deleteMany({
        where: { email: 'achievement-test@example.com' }
      });
      await prisma.achievementCategory.deleteMany({
        where: { name: 'Most Kills' }
      });
    } catch (error) {
      console.error('Failed to cleanup achievement test data:', error);
    }
    await prisma.$disconnect();
  });

  const mockAchievement = {
    title: 'Fastest Killstreak',
    description: 'Achieved 20 kills in under 2 minutes',
    game: 'Call of Duty: Mobile',
    categoryId: '', // Will be set in tests
    userId: '', // Changed from submittedById to userId
  };

  it('should submit a new achievement', async () => {
    const achievementData = {
      ...mockAchievement,
      categoryId: testCategory.id,
      userId: testUser.id, // Changed from submittedById to userId
    };

    const res = await request(app)
      .post('/api/achievements/submit')
      .send(achievementData);

    expect(res.statusCode).toBe(201);
    expect(res.body).toHaveProperty('id');
    expect(res.body.title).toBe(mockAchievement.title);
    expect(res.body.user.id).toBe(testUser.id); // Changed from submittedBy to user
    expect(res.body.category.id).toBe(testCategory.id);
  });

  it('should list all achievements', async () => {
    const res = await request(app).get('/api/achievements');
    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  it('should return an achievement by ID', async () => {
    // First submit an achievement
    const achievementData = {
      ...mockAchievement,
      categoryId: testCategory.id,
      userId: testUser.id, // Changed from submittedById to userId
    };

    const submitRes = await request(app)
      .post('/api/achievements/submit')
      .send(achievementData);

    const id = submitRes.body.id;

    const getRes = await request(app).get(`/api/achievements/${id}`);
    expect(getRes.statusCode).toBe(200);
    expect(getRes.body).toHaveProperty('id', id);
    expect(getRes.body.user.id).toBe(testUser.id); // Changed from submittedBy to user
  });

  it('should return 404 for non-existent achievement', async () => {
    const res = await request(app).get('/api/achievements/550e8400-e29b-41d4-a716-446655440000');
    expect(res.statusCode).toBe(404);
  });
});
