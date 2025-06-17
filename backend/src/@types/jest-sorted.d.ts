// src/@types/jest-sorted.d.ts
import 'jest-sorted';

declare global {
  namespace jest {
    interface Matchers<R> {
      toBeSortedBy(property: string, options?: { descending?: boolean }): R;
    }
  }
}