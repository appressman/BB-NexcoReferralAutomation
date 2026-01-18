/**
 * Timestamp utilities
 */

/**
 * Get current Unix timestamp in seconds
 */
export function now(): Date {
  return new Date();
}

/**
 * Convert Unix timestamp to Date
 */
export function toDate(timestamp: number): Date {
  return new Date(timestamp * 1000);
}

/**
 * Convert Date to Unix timestamp
 */
export function fromDate(date: Date): number {
  return Math.floor(date.getTime() / 1000);
}

/**
 * Get Unix timestamp from milliseconds ago
 */
export function ago(milliseconds: number): Date {
  return new Date(Date.now() - milliseconds);
}

/**
 * Check if a date is in the past
 */
export function isPast(date: Date): boolean {
  return date.getTime() < Date.now();
}

/**
 * Check if a date is in the future
 */
export function isFuture(date: Date): boolean {
  return date.getTime() > Date.now();
}
