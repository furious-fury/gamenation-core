// Test setup file
import * as dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';
import { afterAll } from '@jest/globals';

// Load environment variables from .env file
dotenv.config();

// Set test environment variables if not already set
if (!process.env.JWT_SECRET) {
  process.env.JWT_SECRET = 'test-jwt-secret-key-for-testing-only';
}

if (!process.env.DATABASE_URL) {
  console.warn('DATABASE_URL not set - tests may fail');
}

const prisma = new PrismaClient();

// Only clean up at the very end of all tests
afterAll(async () => {
  try {
    console.log('Final cleanup...');
    // Clean up everything at the end - order matters for foreign key constraints
    await prisma.vote.deleteMany();
    await prisma.achievement.deleteMany(); // Delete achievements first
    await prisma.achievementCategory.deleteMany(); // Then delete categories
    await prisma.teamMember.deleteMany();
    await prisma.team.deleteMany();
    await prisma.organizationMember.deleteMany();
    await prisma.organization.deleteMany();
    await prisma.user.deleteMany();
    console.log('Final cleanup complete');
  } catch (error) {
    console.error('Failed to perform final cleanup:', error);
  } finally {
    await prisma.$disconnect();
  }
}, 30000); // 30 second timeout
