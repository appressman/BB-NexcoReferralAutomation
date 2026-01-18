import { describe, it, expect, afterEach, beforeAll } from 'vitest';
import { BrowserManager } from '../../../../src/services/scraper/browser.js';

// Check if browser can be launched
let canLaunchBrowser = false;
beforeAll(async () => {
  const testManager = new BrowserManager({ timeout: 5000 });
  try {
    await testManager.launch();
    canLaunchBrowser = true;
    await testManager.close();
  } catch {
    canLaunchBrowser = false;
  }
});

describe('BrowserManager', () => {
  let browserManager: BrowserManager;

  afterEach(async () => {
    if (browserManager) {
      await browserManager.close();
    }
  });

  describe('constructor', () => {
    it('should use default options when none provided', () => {
      browserManager = new BrowserManager();
      const options = browserManager.getOptions();

      expect(options.headless).toBe(true);
      expect(options.slowMo).toBe(0);
      expect(options.timeout).toBe(30000);
      expect(options.viewport.width).toBe(1920);
      expect(options.viewport.height).toBe(1080);
    });

    it('should merge provided options with defaults', () => {
      browserManager = new BrowserManager({
        headless: false,
        timeout: 10000,
      });
      const options = browserManager.getOptions();

      expect(options.headless).toBe(false);
      expect(options.timeout).toBe(10000);
      expect(options.slowMo).toBe(0); // Default
    });
  });

  describe('isRunning', () => {
    it('should return false before launch', () => {
      browserManager = new BrowserManager();
      expect(browserManager.isRunning()).toBe(false);
    });
  });

  describe('launch', () => {
    it.skipIf(!canLaunchBrowser)('should launch browser and return instance', async () => {
      browserManager = new BrowserManager({ timeout: 10000 });

      const browser = await browserManager.launch();

      expect(browser).toBeDefined();
      expect(browserManager.isRunning()).toBe(true);
    }, 30000);

    it.skipIf(!canLaunchBrowser)('should return same browser on multiple calls', async () => {
      browserManager = new BrowserManager({ timeout: 10000 });

      const browser1 = await browserManager.launch();
      const browser2 = await browserManager.launch();

      expect(browser1).toBe(browser2);
    }, 30000);
  });

  describe('getPage', () => {
    it.skipIf(!canLaunchBrowser)('should return a configured page', async () => {
      browserManager = new BrowserManager({
        timeout: 10000,
        viewport: { width: 1280, height: 720 },
      });

      const page = await browserManager.getPage();

      expect(page).toBeDefined();

      const viewport = page.viewport();
      expect(viewport?.width).toBe(1280);
      expect(viewport?.height).toBe(720);

      await page.close();
    }, 30000);

    it.skipIf(!canLaunchBrowser)('should auto-launch browser if not running', async () => {
      browserManager = new BrowserManager({ timeout: 10000 });
      expect(browserManager.isRunning()).toBe(false);

      const page = await browserManager.getPage();

      expect(browserManager.isRunning()).toBe(true);
      expect(page).toBeDefined();

      await page.close();
    }, 30000);
  });

  describe('close', () => {
    it.skipIf(!canLaunchBrowser)('should close running browser', async () => {
      browserManager = new BrowserManager({ timeout: 10000 });
      await browserManager.launch();

      expect(browserManager.isRunning()).toBe(true);

      await browserManager.close();

      expect(browserManager.isRunning()).toBe(false);
    }, 30000);

    it('should handle close when not running', async () => {
      browserManager = new BrowserManager();

      // Should not throw
      await browserManager.close();

      expect(browserManager.isRunning()).toBe(false);
    });

    it.skipIf(!canLaunchBrowser)('should allow re-launch after close', async () => {
      browserManager = new BrowserManager({ timeout: 10000 });

      await browserManager.launch();
      await browserManager.close();
      expect(browserManager.isRunning()).toBe(false);

      const browser = await browserManager.launch();
      expect(browser).toBeDefined();
      expect(browserManager.isRunning()).toBe(true);
    }, 60000);
  });

  describe('getOptions', () => {
    it('should return a copy of options', () => {
      browserManager = new BrowserManager({
        headless: true,
        timeout: 5000,
      });

      const options1 = browserManager.getOptions();
      const options2 = browserManager.getOptions();

      expect(options1).toEqual(options2);
      expect(options1).not.toBe(options2); // Different objects
    });
  });
});
