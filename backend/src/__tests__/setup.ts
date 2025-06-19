// src/__tests__/setup.ts
import { PrismaClient, Prisma } from '@prisma/client';
import { mockDeep, mockReset, DeepMockProxy } from 'jest-mock-extended';

if (process.env.NODE_ENV !== 'test') {
  throw new Error('Tests must be run with NODE_ENV=test');
}

const prismaMock = mockDeep<PrismaClient>();

global.prisma = prismaMock as unknown as PrismaClient;

beforeEach(() => {
  mockReset(prismaMock);
  prismaMock.$queryRaw.mockResolvedValue([]);
  prismaMock.$executeRaw.mockResolvedValue(0);
  
  // Properly typed transaction mock
  prismaMock.$transaction.mockImplementation(async (fn: any) => {
    if (Array.isArray(fn)) {
      return Promise.all(fn);
    }
    if (typeof fn === 'function') {
      return fn(prismaMock);
    }
    return Promise.resolve();
  });
});

afterAll(async () => {
  await prismaMock.$disconnect();
  jest.clearAllMocks();
  jest.useRealTimers();
});

jest.setTimeout(60000);

export { prismaMock };

declare global {
  var prisma: PrismaClient;
}