import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Page, ElementHandle, Keyboard, Mouse } from 'puppeteer';
import { LinkedInAuthWallHandler } from '../../../../../src/services/scraper/linkedin/auth-wall.js';
import { LINKEDIN_SELECTORS } from '../../../../../src/services/scraper/linkedin/selectors.js';

// Mock page object creator
function createMockPage(options: {
  existingSelectors?: string[];
  clickableSelectors?: string[];
}): Page {
  const existingSelectors = new Set(options.existingSelectors ?? []);
  const clickableSelectors = new Set(options.clickableSelectors ?? []);

  const mockKeyboard = {
    press: vi.fn().mockResolvedValue(undefined),
  } as unknown as Keyboard;

  const mockMouse = {
    click: vi.fn().mockResolvedValue(undefined),
  } as unknown as Mouse;

  const mockPage = {
    $: vi.fn().mockImplementation(async (selector: string) => {
      if (existingSelectors.has(selector)) {
        return {
          click: vi.fn().mockImplementation(async () => {
            if (clickableSelectors.has(selector)) {
              // After clicking, remove the selector to simulate dismissal
              existingSelectors.delete(LINKEDIN_SELECTORS.authWall.modalContainer);
            }
          }),
        } as unknown as ElementHandle;
      }
      return null;
    }),
    waitForSelector: vi.fn().mockImplementation(async (selector: string, opts: { timeout?: number } = {}) => {
      if (existingSelectors.has(selector)) {
        return {} as ElementHandle;
      }
      throw new Error(`Selector ${selector} not found`);
    }),
    keyboard: mockKeyboard,
    mouse: mockMouse,
    evaluate: vi.fn().mockResolvedValue(undefined),
  } as unknown as Page;

  return mockPage;
}

describe('LinkedInAuthWallHandler', () => {
  let handler: LinkedInAuthWallHandler;

  beforeEach(() => {
    handler = new LinkedInAuthWallHandler();
  });

  describe('detectAuthWall', () => {
    it('should detect modal auth wall', async () => {
      const page = createMockPage({
        existingSelectors: [
          LINKEDIN_SELECTORS.authWall.modalContainer,
          LINKEDIN_SELECTORS.profile.profileCard,
        ],
      });

      const result = await handler.detectAuthWall(page);

      expect(result).toBe('modal');
    });

    it('should detect banner auth wall', async () => {
      const page = createMockPage({
        existingSelectors: [
          LINKEDIN_SELECTORS.authWall.bannerDismiss,
          LINKEDIN_SELECTORS.profile.profileCard,
        ],
      });

      const result = await handler.detectAuthWall(page);

      expect(result).toBe('banner');
    });

    it('should detect full page auth wall', async () => {
      const page = createMockPage({
        existingSelectors: [LINKEDIN_SELECTORS.authWall.authWallOverlay],
        // No profile card - indicates full page block
      });

      const result = await handler.detectAuthWall(page);

      expect(result).toBe('full_page');
    });

    it('should detect soft wall', async () => {
      const page = createMockPage({
        existingSelectors: [
          LINKEDIN_SELECTORS.authWall.softWallContent,
          LINKEDIN_SELECTORS.profile.profileCard,
        ],
      });

      const result = await handler.detectAuthWall(page);

      expect(result).toBe('soft_wall');
    });

    it('should return null when no auth wall present', async () => {
      const page = createMockPage({
        existingSelectors: [LINKEDIN_SELECTORS.profile.profileCard],
      });

      const result = await handler.detectAuthWall(page);

      expect(result).toBeNull();
    });
  });

  describe('dismissAuthWall', () => {
    it('should return true when no wall to dismiss', async () => {
      const page = createMockPage({
        existingSelectors: [LINKEDIN_SELECTORS.profile.profileCard],
      });

      const result = await handler.dismissAuthWall(page);

      expect(result).toBe(true);
    });

    it('should return false for full page auth', async () => {
      const page = createMockPage({
        existingSelectors: [LINKEDIN_SELECTORS.authWall.authWallOverlay],
      });

      const result = await handler.dismissAuthWall(page);

      expect(result).toBe(false);
    });

    it('should return true for soft wall', async () => {
      const page = createMockPage({
        existingSelectors: [
          LINKEDIN_SELECTORS.authWall.softWallContent,
          LINKEDIN_SELECTORS.profile.profileCard,
        ],
      });

      const result = await handler.dismissAuthWall(page);

      expect(result).toBe(true);
    });

    it('should attempt to dismiss banner', async () => {
      const page = createMockPage({
        existingSelectors: [
          LINKEDIN_SELECTORS.authWall.bannerDismiss,
          LINKEDIN_SELECTORS.profile.profileCard,
        ],
        clickableSelectors: [LINKEDIN_SELECTORS.authWall.bannerDismiss],
      });

      const result = await handler.dismissAuthWall(page);

      expect(result).toBe(true);
    });
  });

  describe('waitForContentLoad', () => {
    it('should return true when profile card loads', async () => {
      const page = createMockPage({
        existingSelectors: [LINKEDIN_SELECTORS.profile.profileCard],
      });

      const result = await handler.waitForContentLoad(page);

      expect(result).toBe(true);
    });

    it('should return true when name heading loads', async () => {
      // Note: waitForContentLoad checks both profileCard and nameHeading via Promise.race
      // Mock needs at least one to exist
      const page = createMockPage({
        existingSelectors: [
          LINKEDIN_SELECTORS.profile.nameHeading,
          LINKEDIN_SELECTORS.profile.profileCard,
        ],
      });

      const result = await handler.waitForContentLoad(page);

      expect(result).toBe(true);
    });

    it('should return false when no content loads', async () => {
      const page = createMockPage({
        existingSelectors: [],
      });

      const result = await handler.waitForContentLoad(page);

      expect(result).toBe(false);
    });
  });

  describe('handleAuthWall', () => {
    it('should return success when no auth wall', async () => {
      const page = createMockPage({
        existingSelectors: [LINKEDIN_SELECTORS.profile.profileCard],
      });

      const result = await handler.handleAuthWall(page);

      expect(result.type).toBeNull();
      expect(result.dismissed).toBe(true);
      expect(result.contentAccessible).toBe(true);
    });

    it('should handle soft wall successfully', async () => {
      const page = createMockPage({
        existingSelectors: [
          LINKEDIN_SELECTORS.authWall.softWallContent,
          LINKEDIN_SELECTORS.profile.profileCard,
        ],
      });

      const result = await handler.handleAuthWall(page);

      expect(result.type).toBe('soft_wall');
      expect(result.dismissed).toBe(true);
      expect(result.contentAccessible).toBe(true);
    });

    it('should handle full page block', async () => {
      const page = createMockPage({
        existingSelectors: [LINKEDIN_SELECTORS.authWall.authWallOverlay],
      });

      const result = await handler.handleAuthWall(page);

      expect(result.type).toBe('full_page');
      expect(result.dismissed).toBe(false);
      expect(result.contentAccessible).toBe(false);
    });
  });
});
