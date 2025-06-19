module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/src'],
  testTimeout: 60000, // Increased timeout to 60 seconds
  setupFilesAfterEnv: ['<rootDir>/src/__tests__/setup.ts'],
  collectCoverageFrom: [
    'src/controllers/**/*.ts',
    '!src/controllers/**/*.d.ts',
    '!src/controllers/**/*.test.ts',
    '!src/__tests__/setup.ts',
    '!src/__tests__/test-utils.ts',
  ],
  coverageDirectory: 'coverage',
  coverageReporters: ['text', 'lcov'],
  testPathIgnorePatterns: [
    '/node_modules/',
    '/src/__tests__/setup.ts$',
    '/src/__tests__/test-utils.ts$',
  ],
  transformIgnorePatterns: ['/node_modules/', '\\.pnp\\.[^\\/]+$'],
  detectOpenHandles: true, // Detect async operations that keep tests running
  forceExit: true, // Force exit when tests are done
  verbose: true, // Show more detailed test output
  testMatch: ['**/__tests__/**/*.test.ts'], // Only run .test.ts files in __tests__ directories
  moduleFileExtensions: ['ts', 'js', 'json', 'node'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1', // Support for @/ imports
    '^\\./mailTemplates': '<rootDir>/src/utils/mailTemplates',
  },
  globals: {
    'ts-jest': {
      tsconfig: 'tsconfig.json',
      isolatedModules: true, // Speed up tests by skipping type checking
    },
  },
  transform: {
    '^.+\\.tsx?$': ['ts-jest', {
      tsconfig: 'tsconfig.test.json',
    }]
  },
};
