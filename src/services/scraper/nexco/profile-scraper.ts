/**
 * neXco member profile scraper
 */

import type { Page } from 'puppeteer';
import { BrowserManager } from '../browser.js';
import { RateLimiter } from '../rate-limiter.js';
import { extractText, extractAttribute, humanLikeDelay, extractAllText } from '../utils.js';
import {
  NEXCO_SELECTORS,
  extractNexcoId,
  isNexcoProfileUrl,
} from './selectors.js';
import type {
  NexcoMemberProfile,
  NexcoScraperOptions,
  NexcoScrapeResult,
  NexcoCredentials,
} from './types.js';

const DEFAULT_OPTIONS: NexcoScraperOptions = {
  maxRetries: 3,
};

/**
 * Scrapes neXco member profiles for contact data
 */
export class NexcoProfileScraper {
  private browserManager: BrowserManager;
  private rateLimiter: RateLimiter;
  private options: NexcoScraperOptions;
  private isAuthenticated: boolean = false;

  constructor(
    browserManager: BrowserManager,
    rateLimiter: RateLimiter,
    options?: Partial<NexcoScraperOptions>
  ) {
    this.browserManager = browserManager;
    this.rateLimiter = rateLimiter;
    this.options = { ...DEFAULT_OPTIONS, ...options };
  }

  /**
   * Authenticate with neXco platform
   */
  async authenticate(credentials: NexcoCredentials): Promise<boolean> {
    const page = await this.browserManager.getPage();

    try {
      const selectors = NEXCO_SELECTORS.auth;

      // Check if already logged in
      const alreadyLoggedIn = await page.$(selectors.loggedInIndicator);
      if (alreadyLoggedIn) {
        this.isAuthenticated = true;
        return true;
      }

      // Wait for login form
      await page.waitForSelector(selectors.loginForm, { timeout: 10000 });

      // Fill in credentials
      await page.type(selectors.emailInput, credentials.email, { delay: 50 });
      await humanLikeDelay();
      await page.type(selectors.passwordInput, credentials.password, { delay: 50 });
      await humanLikeDelay();

      // Submit form
      await page.click(selectors.submitButton);

      // Wait for login to complete
      await Promise.race([
        page.waitForSelector(selectors.loggedInIndicator, { timeout: 15000 }),
        page.waitForSelector(selectors.loginError, { timeout: 15000 }),
      ]);

      // Check if login was successful
      const loginError = await page.$(selectors.loginError);
      if (loginError) {
        this.isAuthenticated = false;
        return false;
      }

      this.isAuthenticated = true;
      return true;
    } catch {
      this.isAuthenticated = false;
      return false;
    } finally {
      await page.close();
    }
  }

  /**
   * Check if currently authenticated
   */
  getAuthStatus(): boolean {
    return this.isAuthenticated;
  }

  /**
   * Scrape a single neXco member profile
   */
  async scrapeProfile(nexcoUrl: string): Promise<NexcoMemberProfile | null> {
    if (!isNexcoProfileUrl(nexcoUrl)) {
      return null;
    }

    const result = await this.scrapeWithRetry(nexcoUrl);
    return result.profile;
  }

  /**
   * Scrape multiple neXco profiles
   */
  async scrapeProfiles(urls: string[]): Promise<Map<string, NexcoMemberProfile | null>> {
    const results = new Map<string, NexcoMemberProfile | null>();

    for (const url of urls) {
      try {
        const profile = await this.scrapeProfile(url);
        results.set(url, profile);
      } catch (error) {
        results.set(url, null);
      }
    }

    return results;
  }

  /**
   * Scrape with retry logic
   */
  private async scrapeWithRetry(nexcoUrl: string): Promise<NexcoScrapeResult> {
    let lastError: string | undefined;

    for (let attempt = 0; attempt < this.options.maxRetries; attempt++) {
      try {
        return await this.rateLimiter.throttle(async () => {
          return await this.performScrape(nexcoUrl);
        });
      } catch (error) {
        lastError = error instanceof Error ? error.message : 'Unknown error';
        if (attempt < this.options.maxRetries - 1) {
          await humanLikeDelay();
        }
      }
    }

    return {
      success: false,
      profile: null,
      error: lastError,
      requiresAuth: false,
    };
  }

  /**
   * Perform the actual scrape
   */
  private async performScrape(nexcoUrl: string): Promise<NexcoScrapeResult> {
    const page = await this.browserManager.getPage();

    try {
      // Navigate to profile
      await page.goto(nexcoUrl, { waitUntil: 'networkidle2', timeout: 30000 });

      // Check for auth requirement
      const loginForm = await page.$(NEXCO_SELECTORS.auth.loginForm);
      if (loginForm) {
        return {
          success: false,
          profile: null,
          error: 'Authentication required',
          requiresAuth: true,
        };
      }

      // Wait for profile to load
      await page.waitForSelector(NEXCO_SELECTORS.profile.container, { timeout: 10000 });

      // Extract profile data
      const profile = await this.extractProfileData(page, nexcoUrl);

      return {
        success: true,
        profile,
        requiresAuth: false,
      };
    } finally {
      await page.close();
    }
  }

  /**
   * Extract all profile data from page
   */
  private async extractProfileData(page: Page, nexcoUrl: string): Promise<NexcoMemberProfile> {
    const selectors = NEXCO_SELECTORS.profile;

    // Extract basic info
    const name = (await extractText(page, selectors.name)) ?? 'Unknown';
    const company = await extractText(page, selectors.company);
    const profession = await extractText(page, selectors.profession);
    const email = await this.extractEmail(page);
    const phone = await this.extractPhone(page);
    const location = await extractText(page, selectors.location);
    const chapter = await extractText(page, selectors.chapter);
    const memberSince = await extractText(page, selectors.memberSince);
    const bio = await extractText(page, selectors.bio);

    // Extract arrays
    const specialties = await extractAllText(page, selectors.specialties);

    // Extract links
    const linkedInUrl = await extractAttribute(page, selectors.linkedIn, 'href');
    const websiteUrl = await extractAttribute(page, selectors.website, 'href');
    const profileImageUrl = await extractAttribute(page, selectors.profileImage, 'src');

    // Parse name into first/last
    const { firstName, lastName } = this.parseName(name);

    return {
      nexcoId: extractNexcoId(nexcoUrl) ?? nexcoUrl,
      nexcoUrl,
      name,
      firstName,
      lastName,
      company,
      profession,
      email,
      phone,
      location,
      chapter,
      memberSince,
      bio,
      specialties,
      linkedInUrl: this.normalizeLinkedInUrl(linkedInUrl),
      websiteUrl,
      profileImageUrl,
      scrapedAt: Date.now(),
    };
  }

  /**
   * Extract email from page (handles mailto: links)
   */
  private async extractEmail(page: Page): Promise<string | null> {
    const selectors = NEXCO_SELECTORS.profile;

    try {
      const emailHref = await extractAttribute(page, selectors.email, 'href');
      if (emailHref && emailHref.startsWith('mailto:')) {
        return emailHref.replace('mailto:', '').split('?')[0];
      }

      // Try getting text content
      const emailText = await extractText(page, selectors.email);
      if (emailText && this.isValidEmail(emailText)) {
        return emailText;
      }

      return null;
    } catch {
      return null;
    }
  }

  /**
   * Extract phone from page (handles tel: links)
   */
  private async extractPhone(page: Page): Promise<string | null> {
    const selectors = NEXCO_SELECTORS.profile;

    try {
      const phoneHref = await extractAttribute(page, selectors.phone, 'href');
      if (phoneHref && phoneHref.startsWith('tel:')) {
        return this.normalizePhone(phoneHref.replace('tel:', ''));
      }

      // Try getting text content
      const phoneText = await extractText(page, selectors.phone);
      if (phoneText) {
        return this.normalizePhone(phoneText);
      }

      return null;
    } catch {
      return null;
    }
  }

  /**
   * Parse full name into first and last name
   */
  private parseName(fullName: string): { firstName: string | null; lastName: string | null } {
    const parts = fullName.trim().split(/\s+/);

    if (parts.length === 0) {
      return { firstName: null, lastName: null };
    }

    if (parts.length === 1) {
      return { firstName: parts[0], lastName: null };
    }

    return {
      firstName: parts[0],
      lastName: parts.slice(1).join(' '),
    };
  }

  /**
   * Validate email format
   */
  private isValidEmail(email: string): boolean {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  /**
   * Normalize phone number
   */
  private normalizePhone(phone: string): string {
    // Remove common formatting characters
    return phone.replace(/[\s\-\(\)\.]/g, '');
  }

  /**
   * Normalize LinkedIn URL to standard format
   */
  private normalizeLinkedInUrl(url: string | null): string | null {
    if (!url) return null;

    // Ensure it's a valid LinkedIn URL
    if (!url.includes('linkedin.com')) {
      return null;
    }

    // Convert to standard format
    const match = url.match(/linkedin\.com\/in\/([a-zA-Z0-9\-_%]+)/);
    if (match) {
      return `https://www.linkedin.com/in/${match[1]}/`;
    }

    return url;
  }
}
