import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import prettier from 'eslint-config-prettier';
import globals from 'globals';

export default tseslint.config(
  {
    ignores: ['dist', 'coverage', 'node_modules', 'prisma/migrations', '**/*.js'],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    languageOptions: {
      globals: {
        ...globals.node,
        ...globals.jest,
      },
    },
    rules: {
      // Tighten incrementally: flag `any` and unused vars as warnings for now
      // so the existing codebase lints clean while we chip away at them.
      '@typescript-eslint/no-explicit-any': 'warn',
      '@typescript-eslint/no-unused-vars': [
        'warn',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      // Global augmentation (declare global { namespace Express }) is a valid
      // pattern for typing req.user; allow declaration namespaces only.
      '@typescript-eslint/no-namespace': ['error', { allowDeclarations: true }],
      // Downgrade for now; we'll convert @ts-ignore -> @ts-expect-error later.
      '@typescript-eslint/ban-ts-comment': 'warn',
      // Enforce the shared Prisma singleton — a new PrismaClient() per module
      // exhausts the connection pool. Import { prisma } from src/lib/prisma.
      'no-restricted-syntax': [
        'error',
        {
          selector: "NewExpression[callee.name='PrismaClient']",
          message:
            'Do not instantiate PrismaClient directly. Import the shared singleton: import { prisma } from "@/lib/prisma".',
        },
      ],
    },
  },
  {
    // The singleton itself and standalone scripts (seed) may construct a client.
    files: ['src/lib/prisma.ts', 'prisma/**/*.ts'],
    rules: {
      'no-restricted-syntax': 'off',
    },
  },
  // Prettier last so it can turn off any formatting-related lint rules.
  prettier,
);
