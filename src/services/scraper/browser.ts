/**
 * Browser management for Puppeteer-based web scraping
 */

import puppeteer, { Browser, Page } from 'puppeteer';

export interface BrowserOptions {
  headless: boolean;
  slowMo: number;
  timeout: number;
  userAgent: string;
  viewport: { width: number; height: number };
}

const DEFAULT_OPTIONS: BrowserOptions = {
  headless: true,
  slowMo: 0,
  timeout: 30000,
  userAgent:
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  viewport: { width: 1920, height: 1080 },
};

/**
 * Manages browser lifecycle for web scraping
 */
export class BrowserManager {
  private browser: Browser | null = null;
  private options: BrowserOptions;

  constructor(options?: Partial<BrowserOptions>) {
    this.options = { ...DEFAULT_OPTIONS, ...options };
  }

  /**
   * Launch a new browser instance
   */
  async launch(): Promise<Browser> {
    if (this.browser) {
      return this.browser;
    }

    this.browser = await puppeteer.launch({
      headless: this.options.headless,
      slowMo: this.options.slowMo,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-accelerated-2d-canvas',
        '--disable-gpu',
        `--window-size=${this.options.viewport.width},${this.options.viewport.height}`,
      ],
    });

    return this.browser;
  }

  /**
   * Get a new page with configured settings
   */
  async getPage(): Promise<Page> {
    if (!this.browser) {
      await this.launch();
    }

    const page = await this.browser!.newPage();

    // Set user agent
    await page.setUserAgent(this.options.userAgent);

    // Set viewport
    await page.setViewport(this.options.viewport);

    // Set default timeout
    page.setDefaultTimeout(this.options.timeout);
    page.setDefaultNavigationTimeout(this.options.timeout);

    return page;
  }

  /**
   * Close the browser
   */
  async close(): Promise<void> {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
    }
  }

  /**
   * Check if browser is running
   */
  isRunning(): boolean {
    return this.browser !== null && this.browser.connected;
  }

  /**
   * Get the current browser options
   */
  getOptions(): BrowserOptions {
    return { ...this.options };
  }
}
