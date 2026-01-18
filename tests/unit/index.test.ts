import { describe, it, expect } from 'vitest';
import { VERSION, APP_NAME } from '../../src/index.js';

describe('index', () => {
  describe('VERSION', () => {
    it('should export a version string', () => {
      expect(VERSION).toBeDefined();
      expect(typeof VERSION).toBe('string');
    });

    it('should be a valid semver format', () => {
      const semverRegex = /^\d+\.\d+\.\d+$/;
      expect(VERSION).toMatch(semverRegex);
    });

    it('should match package.json version', () => {
      expect(VERSION).toBe('0.1.0');
    });
  });

  describe('APP_NAME', () => {
    it('should export the application name', () => {
      expect(APP_NAME).toBeDefined();
      expect(APP_NAME).toBe('nexco-referral-automation');
    });
  });
});
