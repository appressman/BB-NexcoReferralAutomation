/**
 * Rate limiter for web scraping requests
 */

export interface RateLimitOptions {
  requestsPerMinute: number;
  minDelayMs: number;
  maxDelayMs: number;
  burstLimit: number;
}

const DEFAULT_OPTIONS: RateLimitOptions = {
  requestsPerMinute: 10,
  minDelayMs: 2000,
  maxDelayMs: 5000,
  burstLimit: 3,
};

/**
 * Manages rate limiting for web scraping to avoid detection and blocking
 */
export class RateLimiter {
  private options: RateLimitOptions;
  private requestTimestamps: number[] = [];
  private burstCount: number = 0;
  private lastRequestTime: number = 0;

  constructor(options?: Partial<RateLimitOptions>) {
    this.options = { ...DEFAULT_OPTIONS, ...options };
  }

  /**
   * Wait until rate limit allows next request
   */
  async waitForSlot(): Promise<void> {
    const now = Date.now();

    // Clean up old timestamps (older than 1 minute)
    const oneMinuteAgo = now - 60000;
    this.requestTimestamps = this.requestTimestamps.filter((ts) => ts > oneMinuteAgo);

    // Check if we've exceeded requests per minute
    while (this.requestTimestamps.length >= this.options.requestsPerMinute) {
      const oldestTimestamp = this.requestTimestamps[0];
      const waitTime = oldestTimestamp + 60000 - now;
      if (waitTime > 0) {
        await this.delay(waitTime);
      }
      // Re-clean timestamps after waiting
      const newNow = Date.now();
      this.requestTimestamps = this.requestTimestamps.filter((ts) => ts > newNow - 60000);
    }

    // Check burst limit
    if (this.burstCount >= this.options.burstLimit) {
      // Add extra delay after burst
      const extraDelay = this.getRandomDelay() * 2;
      await this.delay(extraDelay);
      this.burstCount = 0;
    }

    // Ensure minimum delay between requests
    const timeSinceLastRequest = now - this.lastRequestTime;
    if (this.lastRequestTime > 0 && timeSinceLastRequest < this.options.minDelayMs) {
      await this.delay(this.options.minDelayMs - timeSinceLastRequest);
    }

    // Add jitter delay
    const jitterDelay = this.getRandomDelay();
    await this.delay(jitterDelay);

    // Record this request
    const requestTime = Date.now();
    this.requestTimestamps.push(requestTime);
    this.lastRequestTime = requestTime;
    this.burstCount++;
  }

  /**
   * Execute a function with rate limiting
   */
  async throttle<T>(fn: () => Promise<T>): Promise<T> {
    await this.waitForSlot();
    try {
      return await fn();
    } catch (error) {
      // Re-throw after adding a longer delay on error
      await this.delay(this.options.maxDelayMs);
      throw error;
    }
  }

  /**
   * Get the number of requests remaining in the current minute window
   */
  getRemainingRequests(): number {
    const now = Date.now();
    const oneMinuteAgo = now - 60000;
    const recentRequests = this.requestTimestamps.filter((ts) => ts > oneMinuteAgo).length;
    return Math.max(0, this.options.requestsPerMinute - recentRequests);
  }

  /**
   * Reset the rate limiter state
   */
  reset(): void {
    this.requestTimestamps = [];
    this.burstCount = 0;
    this.lastRequestTime = 0;
  }

  /**
   * Get a random delay between min and max
   */
  private getRandomDelay(): number {
    return (
      this.options.minDelayMs +
      Math.random() * (this.options.maxDelayMs - this.options.minDelayMs)
    );
  }

  /**
   * Delay for specified milliseconds
   */
  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  /**
   * Get current options
   */
  getOptions(): RateLimitOptions {
    return { ...this.options };
  }
}
