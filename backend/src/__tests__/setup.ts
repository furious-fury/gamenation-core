// src/__tests__/setup.ts
import { PrismaClient, Prisma } from '@prisma/client';
import { mockDeep, mockReset, DeepMockProxy } from 'jest-mock-extended';

if (process.env.NODE_ENV !== 'test') {
  throw new Error('Tests must be run with NODE_ENV=test');
}

// Base URL for all API requests
export const API_BASE = '/api/v1';

// Create a mock Prisma client
const prismaMock = mockDeep<PrismaClient>();

// Assign the mock to global for use in tests
global.prisma = prismaMock as unknown as PrismaClient;

// Setup and teardown hooks
beforeEach(() => {
  // Reset all mocks before each test
  jest.clearAllMocks();
  
  // Reset the Prisma mock
  mockReset(prismaMock);
  
  // Setup default mock implementations
  prismaMock.$queryRaw.mockResolvedValue([]);
  prismaMock.$executeRaw.mockResolvedValue(0);
  
  // Setup transaction mock with proper Prisma types
  prismaMock.$transaction.mockImplementation(
    async (fn: ((prisma: typeof prismaMock) => Promise<unknown>) | Prisma.PrismaPromise<unknown>[], 
    options?: any) => {
      if (Array.isArray(fn)) {
        return Promise.all(fn) as any;
      }
      if (typeof fn === 'function') {
        return fn(prismaMock);
      }
      return Promise.resolve() as any;
    }
  );
});

afterAll(async () => {
  // Cleanup after all tests
  await prismaMock.$disconnect();
  jest.clearAllMocks();
  jest.useRealTimers();
});

// Set test timeout to 60 seconds
jest.setTimeout(60000);

// Export the mock for use in tests
export { prismaMock };

// Extend NodeJS global type with our prisma mock
declare global {
  // eslint-disable-next-line no-var
  var prisma: PrismaClient;
}