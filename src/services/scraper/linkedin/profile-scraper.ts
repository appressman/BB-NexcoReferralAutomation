/**
 * LinkedIn profile scraper
 */

import type { Page } from 'puppeteer';
import { BrowserManager } from '../browser.js';
import { RateLimiter } from '../rate-limiter.js';
import { LinkedInAuthWallHandler } from './auth-wall.js';
import {
  LINKEDIN_SELECTORS,
  extractLinkedInId,
  isLinkedInProfileUrl,
} from './selectors.js';
import { extractText, extractAllText, scrollToBottom, humanLikeDelay } from '../utils.js';
import type {
  LinkedInProfile,
  ExperienceEntry,
  EducationEntry,
  ScraperOptions,
  ScrapeResult,
} from './types.js';

const DEFAULT_OPTIONS: ScraperOptions = {
  maxRetries: 3,
};

/**
 * Scrapes LinkedIn profiles for contact data
 */
export class LinkedInProfileScraper {
  private browserManager: BrowserManager;
  private rateLimiter: RateLimiter;
  private authWallHandler: LinkedInAuthWallHandler;
  private options: ScraperOptions;

  constructor(
    browserManager: BrowserManager,
    rateLimiter: RateLimiter,
    authWallHandler?: LinkedInAuthWallHandler,
    options?: Partial<ScraperOptions>
  ) {
    this.browserManager = browserManager;
    this.rateLimiter = rateLimiter;
    this.authWallHandler = authWallHandler ?? new LinkedInAuthWallHandler();
    this.options = { ...DEFAULT_OPTIONS, ...options };
  }

  /**
   * Scrape a single LinkedIn profile
   */
  async scrapeProfile(linkedInUrl: string): Promise<LinkedInProfile | null> {
    if (!isLinkedInProfileUrl(linkedInUrl)) {
      return null;
    }

    const result = await this.scrapeWithRetry(linkedInUrl);
    return result.profile;
  }

  /**
   * Scrape multiple LinkedIn profiles
   */
  async scrapeProfiles(urls: string[]): Promise<Map<string, LinkedInProfile | null>> {
    const results = new Map<string, LinkedInProfile | null>();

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
  private async scrapeWithRetry(linkedInUrl: string): Promise<ScrapeResult> {
    let lastError: string | undefined;

    for (let attempt = 0; attempt < this.options.maxRetries; attempt++) {
      try {
        return await this.rateLimiter.throttle(async () => {
          return await this.performScrape(linkedInUrl);
        });
      } catch (error) {
        lastError = error instanceof Error ? error.message : 'Unknown error';
        // Wait before retry
        if (attempt < this.options.maxRetries - 1) {
          await humanLikeDelay();
        }
      }
    }

    return {
      success: false,
      profile: null,
      error: lastError,
      authWallEncountered: false,
    };
  }

  /**
   * Perform the actual scrape
   */
  private async performScrape(linkedInUrl: string): Promise<ScrapeResult> {
    const page = await this.browserManager.getPage();

    try {
      // Navigate to profile
      await page.goto(linkedInUrl, { waitUntil: 'networkidle2', timeout: 30000 });

      // Handle auth wall
      const authResult = await this.authWallHandler.handleAuthWall(page);

      if (!authResult.contentAccessible) {
        return {
          success: false,
          profile: null,
          error: 'Profile requires authentication',
          authWallEncountered: true,
        };
      }

      // Scroll to load lazy content
      await scrollToBottom(page, 5);

      // Extract profile data
      const profile = await this.extractProfileData(page, linkedInUrl);

      return {
        success: true,
        profile,
        authWallEncountered: authResult.type !== null,
      };
    } finally {
      await page.close();
    }
  }

  /**
   * Extract all profile data from page
   */
  private async extractProfileData(page: Page, linkedInUrl: string): Promise<LinkedInProfile> {
    const basicInfo = await this.extractBasicInfo(page);
    const experience = await this.extractExperience(page);
    const education = await this.extractEducation(page);
    const skills = await this.extractSkills(page);

    // Find current job
    const currentJob = experience.find((e) => e.isCurrent);

    return {
      linkedInUrl,
      linkedInId: extractLinkedInId(linkedInUrl),
      name: basicInfo.name ?? 'Unknown',
      firstName: basicInfo.firstName ?? null,
      lastName: basicInfo.lastName ?? null,
      headline: basicInfo.headline ?? null,
      location: basicInfo.location ?? null,
      about: basicInfo.about ?? null,
      currentCompany: currentJob?.company ?? null,
      currentTitle: currentJob?.title ?? null,
      connectionCount: basicInfo.connectionCount ?? null,
      experience,
      education,
      skills,
      scrapedAt: Date.now(),
    };
  }

  /**
   * Extract basic profile info
   */
  private async extractBasicInfo(
    page: Page
  ): Promise<Partial<LinkedInProfile>> {
    const selectors = LINKEDIN_SELECTORS.profile;

    const name = await extractText(page, selectors.nameHeading);
    const headline = await extractText(page, selectors.headline);
    const location = await extractText(page, selectors.location);
    const about = await extractText(page, selectors.aboutText);
    const connectionCount = await extractText(page, selectors.connectionCount);

    // Try to split name into first/last
    const nameParts = name?.split(' ') ?? [];
    const firstName = nameParts[0] ?? null;
    const lastName = nameParts.length > 1 ? nameParts.slice(1).join(' ') : null;

    return {
      name: name ?? 'Unknown',
      firstName,
      lastName,
      headline,
      location,
      about,
      connectionCount,
    };
  }

  /**
   * Extract experience entries
   */
  private async extractExperience(page: Page): Promise<ExperienceEntry[]> {
    const selectors = LINKEDIN_SELECTORS.profile;
    const entries: ExperienceEntry[] = [];

    try {
      // Check if experience section exists
      const sectionExists = await page.$(selectors.experienceSection);
      if (!sectionExists) {
        return entries;
      }

      // Get all experience items
      const items = await page.$$(selectors.experienceItem);

      for (const item of items) {
        try {
          const title = await item.$eval(
            selectors.experienceTitle,
            (el) => el.textContent?.trim() ?? ''
          );
          const company = await item.$eval(
            selectors.experienceCompany,
            (el) => el.textContent?.trim() ?? ''
          );

          if (!title || !company) continue;

          let dates: string | null = null;
          let location: string | null = null;
          let description: string | null = null;

          try {
            dates = await item.$eval(
              selectors.experienceDates,
              (el) => el.textContent?.trim() ?? null
            );
          } catch {
            // No dates
          }

          try {
            location = await item.$eval(
              selectors.experienceLocation,
              (el) => el.textContent?.trim() ?? null
            );
          } catch {
            // No location
          }

          try {
            description = await item.$eval(
              selectors.experienceDescription,
              (el) => el.textContent?.trim() ?? null
            );
          } catch {
            // No description
          }

          const { startDate, endDate, isCurrent } = this.parseDates(dates);

          entries.push({
            title,
            company,
            location,
            startDate,
            endDate,
            description,
            isCurrent,
          });
        } catch {
          // Skip this item
        }
      }
    } catch {
      // No experience section
    }

    return entries;
  }

  /**
   * Extract education entries
   */
  private async extractEducation(page: Page): Promise<EducationEntry[]> {
    const selectors = LINKEDIN_SELECTORS.profile;
    const entries: EducationEntry[] = [];

    try {
      const sectionExists = await page.$(selectors.educationSection);
      if (!sectionExists) {
        return entries;
      }

      const items = await page.$$(selectors.educationItem);

      for (const item of items) {
        try {
          const school = await item.$eval(
            selectors.educationSchool,
            (el) => el.textContent?.trim() ?? ''
          );

          if (!school) continue;

          let degree: string | null = null;
          let dates: string | null = null;

          try {
            degree = await item.$eval(
              selectors.educationDegree,
              (el) => el.textContent?.trim() ?? null
            );
          } catch {
            // No degree
          }

          try {
            dates = await item.$eval(
              selectors.educationDates,
              (el) => el.textContent?.trim() ?? null
            );
          } catch {
            // No dates
          }

          const { startYear, endYear, field } = this.parseEducationInfo(degree, dates);

          entries.push({
            school,
            degree: this.cleanDegree(degree),
            field,
            startYear,
            endYear,
          });
        } catch {
          // Skip this item
        }
      }
    } catch {
      // No education section
    }

    return entries;
  }

  /**
   * Extract skills
   */
  private async extractSkills(page: Page): Promise<string[]> {
    const selectors = LINKEDIN_SELECTORS.profile;

    try {
      const sectionExists = await page.$(selectors.skillsSection);
      if (!sectionExists) {
        return [];
      }

      return await extractAllText(page, selectors.skillItem);
    } catch {
      return [];
    }
  }

  /**
   * Parse date string from LinkedIn
   */
  private parseDates(dateString: string | null): {
    startDate: string | null;
    endDate: string | null;
    isCurrent: boolean;
  } {
    if (!dateString) {
      return { startDate: null, endDate: null, isCurrent: false };
    }

    const isCurrent =
      dateString.toLowerCase().includes('present') ||
      dateString.toLowerCase().includes('current');

    // Try to parse date range (e.g., "Jan 2020 - Present" or "2018 - 2020")
    const parts = dateString.split(/\s*[-–]\s*/);
    const startDate = parts[0]?.trim() || null;
    const endDate = isCurrent ? null : parts[1]?.trim() || null;

    return { startDate, endDate, isCurrent };
  }

  /**
   * Parse education info
   */
  private parseEducationInfo(
    degree: string | null,
    dates: string | null
  ): { startYear: number | null; endYear: number | null; field: string | null } {
    let startYear: number | null = null;
    let endYear: number | null = null;
    let field: string | null = null;

    // Extract years from dates
    if (dates) {
      const years = dates.match(/\d{4}/g);
      if (years && years.length >= 1) {
        startYear = parseInt(years[0], 10);
        if (years.length >= 2) {
          endYear = parseInt(years[1], 10);
        }
      }
    }

    // Try to extract field from degree
    if (degree) {
      const fieldMatch = degree.match(/,\s*(.+)$/);
      if (fieldMatch) {
        field = fieldMatch[1].trim();
      }
    }

    return { startYear, endYear, field };
  }

  /**
   * Clean degree string
   */
  private cleanDegree(degree: string | null): string | null {
    if (!degree) return null;
    // Remove field of study if present
    return degree.replace(/,\s*.+$/, '').trim();
  }
}
