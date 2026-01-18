/**
 * Utility functions for web scraping
 */

import type { Page } from 'puppeteer';

/**
 * Wait for a random delay between min and max milliseconds
 */
export async function randomDelay(min: number, max: number): Promise<void> {
  const delay = min + Math.random() * (max - min);
  await new Promise((resolve) => setTimeout(resolve, delay));
}

/**
 * Wait for a human-like short delay (100-300ms)
 */
export async function humanLikeDelay(): Promise<void> {
  await randomDelay(100, 300);
}

/**
 * Wait for network to be idle
 */
export async function waitForNetworkIdle(page: Page, timeout: number = 30000): Promise<void> {
  try {
    await page.waitForNetworkIdle({ timeout, idleTime: 500 });
  } catch {
    // Network idle timeout is not critical, continue anyway
  }
}

/**
 * Safely click an element, returning whether click was successful
 */
export async function safeClick(page: Page, selector: string): Promise<boolean> {
  try {
    await page.waitForSelector(selector, { visible: true, timeout: 5000 });
    await humanLikeDelay();
    await page.click(selector);
    return true;
  } catch {
    return false;
  }
}

/**
 * Safely type into an input, returning whether typing was successful
 */
export async function safeType(
  page: Page,
  selector: string,
  text: string,
  options?: { delay?: number }
): Promise<boolean> {
  try {
    await page.waitForSelector(selector, { visible: true, timeout: 5000 });
    await humanLikeDelay();
    await page.type(selector, text, { delay: options?.delay ?? 50 });
    return true;
  } catch {
    return false;
  }
}

/**
 * Extract text content from an element
 */
export async function extractText(page: Page, selector: string): Promise<string | null> {
  try {
    const element = await page.waitForSelector(selector, { timeout: 5000 });
    if (!element) return null;

    const text = await page.evaluate((el) => el.textContent, element);
    return text ? text.trim() : null;
  } catch {
    return null;
  }
}

/**
 * Extract an attribute value from an element
 */
export async function extractAttribute(
  page: Page,
  selector: string,
  attr: string
): Promise<string | null> {
  try {
    const element = await page.waitForSelector(selector, { timeout: 5000 });
    if (!element) return null;

    const value = await page.evaluate((el, attribute) => el.getAttribute(attribute), element, attr);
    return value;
  } catch {
    return null;
  }
}

/**
 * Extract all text from multiple elements matching selector
 */
export async function extractAllText(page: Page, selector: string): Promise<string[]> {
  try {
    await page.waitForSelector(selector, { timeout: 5000 });
    const texts = await page.$$eval(selector, (elements) =>
      elements.map((el) => el.textContent?.trim() ?? '').filter((text) => text.length > 0)
    );
    return texts;
  } catch {
    return [];
  }
}

/**
 * Scroll page smoothly
 */
export async function smoothScroll(
  page: Page,
  scrollAmount: number = 300,
  delay: number = 200
): Promise<void> {
  await page.evaluate(
    (amount) => {
      window.scrollBy({ top: amount, behavior: 'smooth' });
    },
    scrollAmount
  );
  await new Promise((resolve) => setTimeout(resolve, delay));
}

/**
 * Scroll to bottom of page with delays
 */
export async function scrollToBottom(page: Page, maxScrolls: number = 10): Promise<void> {
  for (let i = 0; i < maxScrolls; i++) {
    const previousHeight = await page.evaluate(() => document.body.scrollHeight);
    await smoothScroll(page, 500, 300);
    await humanLikeDelay();

    const newHeight = await page.evaluate(() => document.body.scrollHeight);
    if (newHeight === previousHeight) {
      break; // Reached bottom
    }
  }
}

/**
 * Check if an element exists on the page
 */
export async function elementExists(page: Page, selector: string): Promise<boolean> {
  try {
    const element = await page.$(selector);
    return element !== null;
  } catch {
    return false;
  }
}

/**
 * Wait for any of multiple selectors
 */
export async function waitForAnySelector(
  page: Page,
  selectors: string[],
  timeout: number = 10000
): Promise<string | null> {
  const promises = selectors.map(async (selector) => {
    try {
      await page.waitForSelector(selector, { timeout });
      return selector;
    } catch {
      return null;
    }
  });

  const results = await Promise.race([
    Promise.any(promises.filter((p) => p !== null)),
    new Promise<null>((resolve) => setTimeout(() => resolve(null), timeout)),
  ]);

  return results;
}
