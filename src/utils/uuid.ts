/**
 * UUID generation utilities
 */

import { randomUUID } from 'crypto';

/**
 * Generate a new UUID v4
 */
export function generateId(): string {
  return randomUUID();
}
