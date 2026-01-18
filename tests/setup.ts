/**
 * Global test setup and utilities
 */

import { beforeEach, afterEach } from 'vitest';

/**
 * Test fixture helper for creating test data
 */
export function createTestFixture<T>(defaults: T): (overrides?: Partial<T>) => T {
  return (overrides?: Partial<T>): T => ({
    ...defaults,
    ...overrides,
  });
}

/**
 * Clear test database - stub for now, will be implemented with actual DB
 */
export async function clearTestDatabase(): Promise<void> {
  // TODO: Implement when database is set up
  return Promise.resolve();
}

/**
 * Generate a unique test ID
 */
export function generateTestId(prefix = 'test'): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
}

/**
 * Wait for a specified number of milliseconds
 */
export function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Global beforeEach hook for test isolation
 */
beforeEach(() => {
  // Reset any global state before each test
});

/**
 * Global afterEach hook for cleanup
 */
afterEach(() => {
  // Clean up after each test
});
