// src/__tests__/__mocks__/prisma.ts
const prismaMock = {
    user: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
    },
    achievement: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
    },
    achievementCategory: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    vote: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      upsert: jest.fn(),
    },
    $transaction: jest.fn((operations) => Promise.all(operations)),
    $connect: jest.fn(),
    $disconnect: jest.fn(),
    // Add other models as needed
  };
  
  // Mock the PrismaClient
  const mockPrismaClient = {
    get: jest.fn(() => prismaMock),
    set: jest.fn(),
  };
  
  // Mock the Prisma Client
  jest.mock('@prisma/client', () => ({
    PrismaClient: jest.fn(() => prismaMock),
    Prisma: {
      PrismaClientKnownRequestError: jest.fn(),
    },
  }));
  
  // Reset all mocks before each test
  beforeEach(() => {
    jest.clearAllMocks();
    
    // Set up default mock implementations
    prismaMock.user.findUnique.mockResolvedValue(null);
    prismaMock.user.findMany.mockResolvedValue([]);
    prismaMock.user.create.mockImplementation((data) => Promise.resolve({ 
      id: 'user-1', 
      ...data.data,
      createdAt: new Date(),
      updatedAt: new Date()
    }));
    
    // Add more default implementations as needed
  });
  
  export { prismaMock, mockPrismaClient };