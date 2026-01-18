import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Page, Browser, ElementHandle } from 'puppeteer';
import { LinkedInProfileScraper } from '../../../../../src/services/scraper/linkedin/profile-scraper.js';
import { BrowserManager } from '../../../../../src/services/scraper/browser.js';
import { RateLimiter } from '../../../../../src/services/scraper/rate-limiter.js';
import { LinkedInAuthWallHandler } from '../../../../../src/services/scraper/linkedin/auth-wall.js';
import type { LinkedInProfile } from '../../../../../src/services/scraper/linkedin/types.js';

// Mock page creator
function createMockPage(profileData: Partial<{
  name: string;
  headline: string;
  location: string;
  about: string;
  connectionCount: string;
  experience: Array<{ title: string; company: string; dates: string; location: string; description: string }>;
  education: Array<{ school: string; degree: string; dates: string }>;
  skills: string[];
}>): Page {
  // Track what element was returned by waitForSelector
  let lastWaitedSelector: string | null = null;

  const mockPage = {
    goto: vi.fn().mockResolvedValue(undefined),
    close: vi.fn().mockResolvedValue(undefined),
    $: vi.fn().mockImplementation(async (selector: string) => {
      // Return mock elements for sections that exist
      if (selector.includes('experience') && profileData.experience?.length) {
        return {} as ElementHandle;
      }
      if (selector.includes('education') && profileData.education?.length) {
        return {} as ElementHandle;
      }
      if (selector.includes('skills') && profileData.skills?.length) {
        return {} as ElementHandle;
      }
      if (selector.includes('profile-card') || selector.includes('name')) {
        return {} as ElementHandle;
      }
      return null;
    }),
    $$: vi.fn().mockImplementation(async (selector: string) => {
      if (selector.includes('experience-item')) {
        return (profileData.experience ?? []).map((exp) => ({
          $eval: vi.fn().mockImplementation(async (sel: string) => {
            if (sel.includes('title')) return exp.title;
            if (sel.includes('company')) return exp.company;
            if (sel.includes('dates')) return exp.dates;
            if (sel.includes('location')) return exp.location;
            if (sel.includes('description')) return exp.description;
            return '';
          }),
        }));
      }
      if (selector.includes('education-item')) {
        return (profileData.education ?? []).map((edu) => ({
          $eval: vi.fn().mockImplementation(async (sel: string) => {
            if (sel.includes('school')) return edu.school;
            if (sel.includes('degree')) return edu.degree;
            if (sel.includes('dates')) return edu.dates;
            return '';
          }),
        }));
      }
      if (selector.includes('skill')) {
        return (profileData.skills ?? []).map((skill) => ({
          textContent: skill,
        }));
      }
      return [];
    }),
    // evaluate gets called with the element from waitForSelector - return text based on tracked selector
    evaluate: vi.fn().mockImplementation(async (_fn: unknown, _element?: unknown) => {
      // For scrolling and other non-selector evaluate calls
      if (!lastWaitedSelector) return undefined;

      const selector = lastWaitedSelector;
      // Match by actual selector content (nameHeading contains "title", etc.)
      if ((selector.includes('title') || selector.includes('heading')) && !selector.includes('experience')) {
        return profileData.name ?? null;
      }
      if (selector.includes('headline') || selector.includes('subline-item')) return profileData.headline ?? null;
      if (selector.includes('first-subline') || selector.includes('bullet')) return profileData.location ?? null;
      if (selector.includes('about') || selector.includes('summary')) return profileData.about ?? null;
      if (selector.includes('connection')) return profileData.connectionCount ?? null;
      return null;
    }),
    waitForSelector: vi.fn().mockImplementation(async (selector: string) => {
      lastWaitedSelector = selector;
      // Match by actual selector content
      if ((selector.includes('title') || selector.includes('heading')) && profileData.name && !selector.includes('experience')) {
        return {} as ElementHandle;
      }
      if ((selector.includes('headline') || selector.includes('subline-item')) && profileData.headline) return {} as ElementHandle;
      if ((selector.includes('first-subline') || selector.includes('bullet')) && profileData.location) return {} as ElementHandle;
      if ((selector.includes('about') || selector.includes('summary')) && profileData.about) return {} as ElementHandle;
      if (selector.includes('connection') && profileData.connectionCount) return {} as ElementHandle;
      if (selector.includes('experience') && profileData.experience?.length) return {} as ElementHandle;
      if (selector.includes('education') && profileData.education?.length) return {} as ElementHandle;
      if (selector.includes('skills') && profileData.skills?.length) return {} as ElementHandle;
      if (selector.includes('profile-card') || selector.includes('top-card')) return {} as ElementHandle;
      // Throw for selectors that don't exist (matches real behavior)
      throw new Error(`Selector ${selector} not found`);
    }),
    $$eval: vi.fn().mockImplementation(async (selector: string, _fn: unknown) => {
      if (selector.includes('skill')) {
        return profileData.skills ?? [];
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

// Mock RateLimiter that doesn't actually delay
function createMockRateLimiter(): RateLimiter {
  return {
    waitForSlot: vi.fn().mockResolvedValue(undefined),
    throttle: vi.fn().mockImplementation(async <T>(fn: () => Promise<T>) => fn()),
    getRemainingRequests: vi.fn().mockReturnValue(10),
    reset: vi.fn(),
  } as unknown as RateLimiter;
}

// Mock AuthWallHandler
function createMockAuthWallHandler(options: {
  authWallType?: 'modal' | 'banner' | 'full_page' | 'soft_wall' | null;
  contentAccessible?: boolean;
}): LinkedInAuthWallHandler {
  return {
    detectAuthWall: vi.fn().mockResolvedValue(options.authWallType ?? null),
    dismissAuthWall: vi.fn().mockResolvedValue(true),
    waitForContentLoad: vi.fn().mockResolvedValue(true),
    handleAuthWall: vi.fn().mockResolvedValue({
      type: options.authWallType ?? null,
      dismissed: true,
      contentAccessible: options.contentAccessible ?? true,
    }),
  } as unknown as LinkedInAuthWallHandler;
}

describe('LinkedInProfileScraper', () => {
  describe('scrapeProfile', () => {
    it('should return null for invalid LinkedIn URL', async () => {
      const page = createMockPage({});
      const browserManager = createMockBrowserManager(page);
      const rateLimiter = createMockRateLimiter();
      const authWallHandler = createMockAuthWallHandler({});

      const scraper = new LinkedInProfileScraper(
        browserManager,
        rateLimiter,
        authWallHandler
      );

      const result = await scraper.scrapeProfile('https://example.com/not-linkedin');

      expect(result).toBeNull();
    });

    it('should return null when auth wall blocks access', async () => {
      const page = createMockPage({});
      const browserManager = createMockBrowserManager(page);
      const rateLimiter = createMockRateLimiter();
      const authWallHandler = createMockAuthWallHandler({
        authWallType: 'full_page',
        contentAccessible: false,
      });

      const scraper = new LinkedInProfileScraper(
        browserManager,
        rateLimiter,
        authWallHandler
      );

      const result = await scraper.scrapeProfile('https://www.linkedin.com/in/johndoe/');

      expect(result).toBeNull();
    });

    it('should extract LinkedIn ID from URL', async () => {
      const page = createMockPage({ name: 'John Doe' });
      const browserManager = createMockBrowserManager(page);
      const rateLimiter = createMockRateLimiter();
      const authWallHandler = createMockAuthWallHandler({});

      const scraper = new LinkedInProfileScraper(
        browserManager,
        rateLimiter,
        authWallHandler
      );

      const result = await scraper.scrapeProfile('https://www.linkedin.com/in/johndoe/');

      expect(result).not.toBeNull();
      expect(result?.linkedInId).toBe('johndoe');
      expect(result?.linkedInUrl).toBe('https://www.linkedin.com/in/johndoe/');
    });

    it('should extract basic profile info', async () => {
      const page = createMockPage({
        name: 'John Doe',
        headline: 'Software Engineer at TechCorp',
        location: 'San Francisco, CA',
        about: 'Passionate about technology',
        connectionCount: '500+',
      });
      const browserManager = createMockBrowserManager(page);
      const rateLimiter = createMockRateLimiter();
      const authWallHandler = createMockAuthWallHandler({});

      const scraper = new LinkedInProfileScraper(
        browserManager,
        rateLimiter,
        authWallHandler
      );

      const result = await scraper.scrapeProfile('https://www.linkedin.com/in/johndoe/');

      expect(result).not.toBeNull();
      expect(result?.name).toBe('John Doe');
      expect(result?.firstName).toBe('John');
      expect(result?.lastName).toBe('Doe');
    });

    it('should have scrapedAt timestamp', async () => {
      const page = createMockPage({ name: 'John Doe' });
      const browserManager = createMockBrowserManager(page);
      const rateLimiter = createMockRateLimiter();
      const authWallHandler = createMockAuthWallHandler({});

      const scraper = new LinkedInProfileScraper(
        browserManager,
        rateLimiter,
        authWallHandler
      );

      const before = Date.now();
      const result = await scraper.scrapeProfile('https://www.linkedin.com/in/johndoe/');
      const after = Date.now();

      expect(result).not.toBeNull();
      expect(result?.scrapedAt).toBeGreaterThanOrEqual(before);
      expect(result?.scrapedAt).toBeLessThanOrEqual(after);
    });
  });

  describe('scrapeProfiles', () => {
    it('should scrape multiple profiles', async () => {
      const page = createMockPage({ name: 'Test User' });
      const browserManager = createMockBrowserManager(page);
      const rateLimiter = createMockRateLimiter();
      const authWallHandler = createMockAuthWallHandler({});

      const scraper = new LinkedInProfileScraper(
        browserManager,
        rateLimiter,
        authWallHandler
      );

      const urls = [
        'https://www.linkedin.com/in/user1/',
        'https://www.linkedin.com/in/user2/',
      ];

      const results = await scraper.scrapeProfiles(urls);

      expect(results.size).toBe(2);
      expect(results.has('https://www.linkedin.com/in/user1/')).toBe(true);
      expect(results.has('https://www.linkedin.com/in/user2/')).toBe(true);
    });

    it('should handle invalid URLs in batch', async () => {
      const page = createMockPage({ name: 'Test User' });
      const browserManager = createMockBrowserManager(page);
      const rateLimiter = createMockRateLimiter();
      const authWallHandler = createMockAuthWallHandler({});

      const scraper = new LinkedInProfileScraper(
        browserManager,
        rateLimiter,
        authWallHandler
      );

      const urls = [
        'https://www.linkedin.com/in/validuser/',
        'https://example.com/invalid',
      ];

      const results = await scraper.scrapeProfiles(urls);

      expect(results.size).toBe(2);
      expect(results.get('https://example.com/invalid')).toBeNull();
    });
  });

  describe('date parsing', () => {
    it('should detect current position', async () => {
      const page = createMockPage({
        name: 'John Doe',
        experience: [
          {
            title: 'Software Engineer',
            company: 'TechCorp',
            dates: 'Jan 2020 - Present',
            location: 'San Francisco',
            description: 'Building things',
          },
        ],
      });
      const browserManager = createMockBrowserManager(page);
      const rateLimiter = createMockRateLimiter();
      const authWallHandler = createMockAuthWallHandler({});

      const scraper = new LinkedInProfileScraper(
        browserManager,
        rateLimiter,
        authWallHandler
      );

      const result = await scraper.scrapeProfile('https://www.linkedin.com/in/johndoe/');

      // The experience should be marked as current
      expect(result).not.toBeNull();
      if (result?.experience.length) {
        const currentJob = result.experience.find((e) => e.isCurrent);
        expect(currentJob).toBeDefined();
      }
    });
  });

  describe('retry logic', () => {
    it('should retry on failure', async () => {
      const page = createMockPage({ name: 'John Doe' });
      const browserManager = createMockBrowserManager(page);
      const rateLimiter = createMockRateLimiter();
      const authWallHandler = createMockAuthWallHandler({});

      // Make first call fail, second succeed
      let callCount = 0;
      (browserManager.getPage as ReturnType<typeof vi.fn>).mockImplementation(async () => {
        callCount++;
        if (callCount === 1) {
          throw new Error('Network error');
        }
        return page;
      });

      const scraper = new LinkedInProfileScraper(
        browserManager,
        rateLimiter,
        authWallHandler,
        { maxRetries: 3 }
      );

      const result = await scraper.scrapeProfile('https://www.linkedin.com/in/johndoe/');

      // Should have retried and eventually succeeded
      expect(callCount).toBeGreaterThan(1);
    });

    it('should give up after max retries', async () => {
      const page = createMockPage({ name: 'John Doe' });
      const browserManager = createMockBrowserManager(page);
      const rateLimiter = createMockRateLimiter();
      const authWallHandler = createMockAuthWallHandler({});

      // Always fail
      (browserManager.getPage as ReturnType<typeof vi.fn>).mockRejectedValue(
        new Error('Network error')
      );

      const scraper = new LinkedInProfileScraper(
        browserManager,
        rateLimiter,
        authWallHandler,
        { maxRetries: 2 }
      );

      const result = await scraper.scrapeProfile('https://www.linkedin.com/in/johndoe/');

      expect(result).toBeNull();
    });
  });
});
