import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Page, Browser, ElementHandle } from 'puppeteer';
import { NexcoProfileScraper } from '../../../../../src/services/scraper/nexco/profile-scraper.js';
import { BrowserManager } from '../../../../../src/services/scraper/browser.js';
import { RateLimiter } from '../../../../../src/services/scraper/rate-limiter.js';
import type { NexcoMemberProfile } from '../../../../../src/services/scraper/nexco/types.js';

// Mock page creator
function createMockPage(profileData: Partial<{
  name: string;
  company: string;
  profession: string;
  email: string;
  phone: string;
  location: string;
  chapter: string;
  memberSince: string;
  bio: string;
  specialties: string[];
  linkedInUrl: string;
  websiteUrl: string;
  profileImageUrl: string;
  showLoginForm: boolean;
}>): Page {
  let lastWaitedSelector: string | null = null;

  const mockPage = {
    goto: vi.fn().mockResolvedValue(undefined),
    close: vi.fn().mockResolvedValue(undefined),
    type: vi.fn().mockResolvedValue(undefined),
    click: vi.fn().mockResolvedValue(undefined),
    $: vi.fn().mockImplementation(async (selector: string) => {
      // Check for login form
      if (selector.includes('login') && profileData.showLoginForm) {
        return {} as ElementHandle;
      }
      if (selector.includes('login') && !profileData.showLoginForm) {
        return null;
      }
      // Return mock elements for profile data
      if (selector.includes('profile') || selector.includes('container')) {
        return {} as ElementHandle;
      }
      return null;
    }),
    $$: vi.fn().mockImplementation(async (selector: string) => {
      if (selector.includes('specialt') || selector.includes('skill')) {
        return (profileData.specialties ?? []).map((s) => ({
          textContent: s,
        }));
      }
      return [];
    }),
    evaluate: vi.fn().mockImplementation(async (_fn: unknown, _element?: unknown) => {
      if (!lastWaitedSelector) return undefined;

      const selector = lastWaitedSelector;
      if (selector.includes('name') && profileData.name) return profileData.name;
      if (selector.includes('company') && profileData.company) return profileData.company;
      if (selector.includes('profession') && profileData.profession) return profileData.profession;
      if (selector.includes('location') && profileData.location) return profileData.location;
      if (selector.includes('chapter') && profileData.chapter) return profileData.chapter;
      if (selector.includes('member-since') && profileData.memberSince) return profileData.memberSince;
      if (selector.includes('bio') && profileData.bio) return profileData.bio;
      return null;
    }),
    waitForSelector: vi.fn().mockImplementation(async (selector: string) => {
      lastWaitedSelector = selector;
      if (selector.includes('profile') || selector.includes('container')) {
        return {} as ElementHandle;
      }
      if (selector.includes('name') && profileData.name) return {} as ElementHandle;
      if (selector.includes('company') && profileData.company) return {} as ElementHandle;
      if (selector.includes('profession') && profileData.profession) return {} as ElementHandle;
      if (selector.includes('location') && profileData.location) return {} as ElementHandle;
      if (selector.includes('chapter') && profileData.chapter) return {} as ElementHandle;
      if (selector.includes('logged-in')) return {} as ElementHandle;
      throw new Error(`Selector ${selector} not found`);
    }),
    $$eval: vi.fn().mockImplementation(async (selector: string, _fn: unknown) => {
      if (selector.includes('specialt')) {
        return profileData.specialties ?? [];
      }
      return [];
    }),
  } as unknown as Page;

  return mockPage;
}

// Mock BrowserManager
function createMockBrowserManager(page: Page): BrowserManager {
  return {
    launch: vi.fn().mockResolvedValue({} as Browser),
    getPage: vi.fn().mockResolvedValue(page),
    close: vi.fn().mockResolvedValue(undefined),
    isRunning: vi.fn().mockReturnValue(true),
  } as unknown as BrowserManager;
}

// Mock RateLimiter
function createMockRateLimiter(): RateLimiter {
  return {
    waitForSlot: vi.fn().mockResolvedValue(undefined),
    throttle: vi.fn().mockImplementation(async <T>(fn: () => Promise<T>) => fn()),
    getRemainingRequests: vi.fn().mockReturnValue(10),
    reset: vi.fn(),
  } as unknown as RateLimiter;
}

describe('NexcoProfileScraper', () => {
  describe('scrapeProfile', () => {
    it('should return null for invalid neXco URL', async () => {
      const page = createMockPage({});
      const browserManager = createMockBrowserManager(page);
      const rateLimiter = createMockRateLimiter();

      const scraper = new NexcoProfileScraper(browserManager, rateLimiter);
      const result = await scraper.scrapeProfile('https://linkedin.com/in/john');

      expect(result).toBeNull();
    });

    it('should return null when auth is required', async () => {
      const page = createMockPage({ showLoginForm: true });
      const browserManager = createMockBrowserManager(page);
      const rateLimiter = createMockRateLimiter();

      const scraper = new NexcoProfileScraper(browserManager, rateLimiter);
      const result = await scraper.scrapeProfile('https://www.nexco.com/members/john-doe');

      expect(result).toBeNull();
    });

    it('should extract neXco ID from URL', async () => {
      const page = createMockPage({ name: 'John Doe' });
      const browserManager = createMockBrowserManager(page);
      const rateLimiter = createMockRateLimiter();

      const scraper = new NexcoProfileScraper(browserManager, rateLimiter);
      const result = await scraper.scrapeProfile('https://www.nexco.com/members/john-doe');

      expect(result).not.toBeNull();
      expect(result?.nexcoId).toBe('john-doe');
      expect(result?.nexcoUrl).toBe('https://www.nexco.com/members/john-doe');
    });

    it('should extract basic profile info', async () => {
      const page = createMockPage({
        name: 'John Doe',
        company: 'Acme Corp',
        profession: 'Software Engineer',
        location: 'Boston, MA',
      });
      const browserManager = createMockBrowserManager(page);
      const rateLimiter = createMockRateLimiter();

      const scraper = new NexcoProfileScraper(browserManager, rateLimiter);
      const result = await scraper.scrapeProfile('https://www.nexco.com/members/john-doe');

      expect(result).not.toBeNull();
      expect(result?.name).toBe('John Doe');
      expect(result?.firstName).toBe('John');
      expect(result?.lastName).toBe('Doe');
    });

    it('should have scrapedAt timestamp', async () => {
      const page = createMockPage({ name: 'John Doe' });
      const browserManager = createMockBrowserManager(page);
      const rateLimiter = createMockRateLimiter();

      const scraper = new NexcoProfileScraper(browserManager, rateLimiter);

      const before = Date.now();
      const result = await scraper.scrapeProfile('https://www.nexco.com/members/john-doe');
      const after = Date.now();

      expect(result).not.toBeNull();
      expect(result?.scrapedAt).toBeGreaterThanOrEqual(before);
      expect(result?.scrapedAt).toBeLessThanOrEqual(after);
    });

    it('should handle single-word names', async () => {
      const page = createMockPage({ name: 'Madonna' });
      const browserManager = createMockBrowserManager(page);
      const rateLimiter = createMockRateLimiter();

      const scraper = new NexcoProfileScraper(browserManager, rateLimiter);
      const result = await scraper.scrapeProfile('https://www.nexco.com/members/madonna');

      expect(result).not.toBeNull();
      expect(result?.firstName).toBe('Madonna');
      expect(result?.lastName).toBeNull();
    });
  });

  describe('scrapeProfiles', () => {
    it('should scrape multiple profiles', async () => {
      const page = createMockPage({ name: 'Test User' });
      const browserManager = createMockBrowserManager(page);
      const rateLimiter = createMockRateLimiter();

      const scraper = new NexcoProfileScraper(browserManager, rateLimiter);
      const urls = [
        'https://www.nexco.com/members/user1',
        'https://www.nexco.com/members/user2',
      ];

      const results = await scraper.scrapeProfiles(urls);

      expect(results.size).toBe(2);
      expect(results.has('https://www.nexco.com/members/user1')).toBe(true);
      expect(results.has('https://www.nexco.com/members/user2')).toBe(true);
    });

    it('should handle invalid URLs in batch', async () => {
      const page = createMockPage({ name: 'Test User' });
      const browserManager = createMockBrowserManager(page);
      const rateLimiter = createMockRateLimiter();

      const scraper = new NexcoProfileScraper(browserManager, rateLimiter);
      const urls = [
        'https://www.nexco.com/members/validuser',
        'https://linkedin.com/in/invalid',
      ];

      const results = await scraper.scrapeProfiles(urls);

      expect(results.size).toBe(2);
      expect(results.get('https://linkedin.com/in/invalid')).toBeNull();
    });
  });

  describe('getAuthStatus', () => {
    it('should return false by default', async () => {
      const page = createMockPage({});
      const browserManager = createMockBrowserManager(page);
      const rateLimiter = createMockRateLimiter();

      const scraper = new NexcoProfileScraper(browserManager, rateLimiter);

      expect(scraper.getAuthStatus()).toBe(false);
    });
  });

  describe('retry logic', () => {
    it('should retry on failure', async () => {
      const page = createMockPage({ name: 'John Doe' });
      const browserManager = createMockBrowserManager(page);
      const rateLimiter = createMockRateLimiter();

      let callCount = 0;
      (browserManager.getPage as ReturnType<typeof vi.fn>).mockImplementation(async () => {
        callCount++;
        if (callCount === 1) {
          throw new Error('Network error');
        }
        return page;
      });

      const scraper = new NexcoProfileScraper(browserManager, rateLimiter, { maxRetries: 3 });
      const result = await scraper.scrapeProfile('https://www.nexco.com/members/john-doe');

      expect(callCount).toBeGreaterThan(1);
    });

    it('should give up after max retries', async () => {
      const page = createMockPage({ name: 'John Doe' });
      const browserManager = createMockBrowserManager(page);
      const rateLimiter = createMockRateLimiter();

      (browserManager.getPage as ReturnType<typeof vi.fn>).mockRejectedValue(
        new Error('Network error')
      );

      const scraper = new NexcoProfileScraper(browserManager, rateLimiter, { maxRetries: 2 });
      const result = await scraper.scrapeProfile('https://www.nexco.com/members/john-doe');

      expect(result).toBeNull();
    });
  });
});
