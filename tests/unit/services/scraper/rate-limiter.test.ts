import { describe, it, expect, beforeEach } from 'vitest';
import { RateLimiter } from '../../../../src/services/scraper/rate-limiter.js';

describe('RateLimiter', () => {
  let rateLimiter: RateLimiter;

  beforeEach(() => {
    rateLimiter = new RateLimiter({
      requestsPerMinute: 10,
      minDelayMs: 50, // Short delays for testing
      maxDelayMs: 100,
      burstLimit: 3,
    });
  });

  describe('constructor', () => {
    it('should use default options when none provided', () => {
      const limiter = new RateLimiter();
      const options = limiter.getOptions();

      expect(options.requestsPerMinute).toBe(10);
      expect(options.minDelayMs).toBe(2000);
      expect(options.maxDelayMs).toBe(5000);
      expect(options.burstLimit).toBe(3);
    });

    it('should merge provided options with defaults', () => {
      const limiter = new RateLimiter({ requestsPerMinute: 20 });
      const options = limiter.getOptions();

      expect(options.requestsPerMinute).toBe(20);
      expect(options.minDelayMs).toBe(2000); // Default
    });
  });

  describe('waitForSlot', () => {
    it('should respect minimum delay between requests', async () => {
      const startTime = Date.now();

      await rateLimiter.waitForSlot();
      await rateLimiter.waitForSlot();

      const elapsed = Date.now() - startTime;
      // Should have at least minDelayMs between requests plus jitter
      expect(elapsed).toBeGreaterThanOrEqual(50);
    });

    it('should add delay after burst limit', async () => {
      const startTime = Date.now();

      // Make requests up to burst limit
      for (let i = 0; i < 4; i++) {
        await rateLimiter.waitForSlot();
      }

      const elapsed = Date.now() - startTime;
      // After burst, extra delay should be added
      expect(elapsed).toBeGreaterThanOrEqual(100);
    });
  });

  describe('throttle', () => {
    it('should execute the provided function', async () => {
      let executed = false;

      await rateLimiter.throttle(async () => {
        executed = true;
        return 'result';
      });

      expect(executed).toBe(true);
    });

    it('should return the function result', async () => {
      const result = await rateLimiter.throttle(async () => 'test-result');
      expect(result).toBe('test-result');
    });

    it('should re-throw errors from the function', async () => {
      await expect(
        rateLimiter.throttle(async () => {
          throw new Error('Test error');
        })
      ).rejects.toThrow('Test error');
    });

    it('should maintain type safety with generic return', async () => {
      interface TestData {
        name: string;
        value: number;
      }

      const result = await rateLimiter.throttle<TestData>(async () => ({
        name: 'test',
        value: 42,
      }));

      expect(result.name).toBe('test');
      expect(result.value).toBe(42);
    });
  });

  describe('getRemainingRequests', () => {
    it('should return full capacity initially', () => {
      expect(rateLimiter.getRemainingRequests()).toBe(10);
    });

    it('should decrease after requests', async () => {
      await rateLimiter.waitForSlot();
      expect(rateLimiter.getRemainingRequests()).toBe(9);

      await rateLimiter.waitForSlot();
      expect(rateLimiter.getRemainingRequests()).toBe(8);
    });

    it('should never return negative', async () => {
      // Make many requests
      for (let i = 0; i < 5; i++) {
        await rateLimiter.waitForSlot();
      }

      expect(rateLimiter.getRemainingRequests()).toBeGreaterThanOrEqual(0);
    });
  });

  describe('reset', () => {
    it('should clear all state', async () => {
      // Make some requests
      await rateLimiter.waitForSlot();
      await rateLimiter.waitForSlot();

      expect(rateLimiter.getRemainingRequests()).toBe(8);

      rateLimiter.reset();

      expect(rateLimiter.getRemainingRequests()).toBe(10);
    });

    it('should allow immediate requests after reset', async () => {
      // Fill up burst
      for (let i = 0; i < 3; i++) {
        await rateLimiter.waitForSlot();
      }

      rateLimiter.reset();

      const startTime = Date.now();
      await rateLimiter.waitForSlot();
      const elapsed = Date.now() - startTime;

      // Should be fast after reset (just jitter delay)
      expect(elapsed).toBeLessThan(200);
    });
  });

  describe('getOptions', () => {
    it('should return a copy of options', () => {
      const options1 = rateLimiter.getOptions();
      const options2 = rateLimiter.getOptions();

      expect(options1).toEqual(options2);
      expect(options1).not.toBe(options2); // Different objects
    });
  });
});
