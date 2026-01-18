/**
 * LinkedIn auth wall detection and dismissal
 */

import type { Page } from 'puppeteer';
import { LINKEDIN_SELECTORS } from './selectors.js';
import { humanLikeDelay, elementExists, smoothScroll } from '../utils.js';

/**
 * Types of auth walls LinkedIn may show
 */
export type AuthWallType = 'modal' | 'banner' | 'full_page' | 'soft_wall';

/**
 * Result of auth wall handling
 */
export interface AuthWallResult {
  type: AuthWallType | null;
  dismissed: boolean;
  contentAccessible: boolean;
}

/**
 * Handler for LinkedIn's various auth prompts
 */
export class LinkedInAuthWallHandler {
  private selectors = LINKEDIN_SELECTORS.authWall;

  /**
   * Detect what type of auth wall is present
   */
  async detectAuthWall(page: Page): Promise<AuthWallType | null> {
    // Check for full page auth requirement (login form taking over the page)
    const hasFullPageAuth = await elementExists(page, this.selectors.authWallOverlay);
    if (hasFullPageAuth) {
      // Check if it's actually blocking content
      const hasProfileContent = await elementExists(
        page,
        LINKEDIN_SELECTORS.profile.profileCard
      );
      if (!hasProfileContent) {
        return 'full_page';
      }
    }

    // Check for modal popup
    const hasModal = await elementExists(page, this.selectors.modalContainer);
    if (hasModal) {
      return 'modal';
    }

    // Check for banner
    const hasBanner = await elementExists(page, this.selectors.bannerDismiss);
    if (hasBanner) {
      return 'banner';
    }

    // Check for soft wall (content visible but limited)
    const hasSoftWall = await elementExists(page, this.selectors.softWallContent);
    const hasSignInPrompt = await elementExists(page, this.selectors.signInPrompt);
    if (hasSoftWall || hasSignInPrompt) {
      return 'soft_wall';
    }

    return null;
  }

  /**
   * Attempt to dismiss any auth wall
   */
  async dismissAuthWall(page: Page): Promise<boolean> {
    const wallType = await this.detectAuthWall(page);

    if (!wallType) {
      return true; // No wall to dismiss
    }

    switch (wallType) {
      case 'modal':
        return await this.dismissModal(page);

      case 'banner':
        return await this.dismissBanner(page);

      case 'soft_wall':
        // Soft walls usually don't need dismissal, content is visible
        return true;

      case 'full_page':
        // Full page auth cannot be dismissed without login
        return false;

      default:
        return false;
    }
  }

  /**
   * Wait for profile content to load
   */
  async waitForContentLoad(page: Page): Promise<boolean> {
    const profileSelectors = LINKEDIN_SELECTORS.profile;

    try {
      // Wait for any profile indicator
      await Promise.race([
        page.waitForSelector(profileSelectors.profileCard, { timeout: 10000 }),
        page.waitForSelector(profileSelectors.nameHeading, { timeout: 10000 }),
      ]);

      // Scroll to trigger lazy loading
      await this.scrollToLoadContent(page);

      return true;
    } catch {
      return false;
    }
  }

  /**
   * Handle the complete auth wall flow
   */
  async handleAuthWall(page: Page): Promise<AuthWallResult> {
    const type = await this.detectAuthWall(page);

    if (!type) {
      return {
        type: null,
        dismissed: true,
        contentAccessible: true,
      };
    }

    const dismissed = await this.dismissAuthWall(page);

    if (dismissed) {
      await humanLikeDelay();
    }

    const contentAccessible = await this.waitForContentLoad(page);

    return {
      type,
      dismissed,
      contentAccessible,
    };
  }

  /**
   * Dismiss a modal auth wall
   */
  private async dismissModal(page: Page): Promise<boolean> {
    await humanLikeDelay();

    // Try various dismiss buttons
    const dismissSelectors = [
      this.selectors.modalCloseIcon,
      this.selectors.modalDismissButton,
      this.selectors.notNowButton,
    ];

    for (const selector of dismissSelectors) {
      try {
        const button = await page.$(selector);
        if (button) {
          await button.click();
          await humanLikeDelay();

          // Check if modal is gone
          const stillHasModal = await elementExists(page, this.selectors.modalContainer);
          if (!stillHasModal) {
            return true;
          }
        }
      } catch {
        // Continue to next selector
      }
    }

    // Try pressing Escape key
    try {
      await page.keyboard.press('Escape');
      await humanLikeDelay();

      const stillHasModal = await elementExists(page, this.selectors.modalContainer);
      if (!stillHasModal) {
        return true;
      }
    } catch {
      // Continue
    }

    // Try clicking outside the modal
    try {
      await page.mouse.click(10, 10);
      await humanLikeDelay();

      const stillHasModal = await elementExists(page, this.selectors.modalContainer);
      return !stillHasModal;
    } catch {
      return false;
    }
  }

  /**
   * Dismiss a banner auth prompt
   */
  private async dismissBanner(page: Page): Promise<boolean> {
    try {
      const dismissButton = await page.$(this.selectors.bannerDismiss);
      if (dismissButton) {
        await dismissButton.click();
        await humanLikeDelay();
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }

  /**
   * Scroll page to trigger lazy loading of content
   */
  private async scrollToLoadContent(page: Page): Promise<void> {
    // Scroll down gradually to load lazy content
    for (let i = 0; i < 3; i++) {
      await smoothScroll(page, 500, 200);
      await humanLikeDelay();
    }

    // Scroll back to top
    await page.evaluate(() => window.scrollTo(0, 0));
    await humanLikeDelay();
  }
}
