import { describe, it, expect } from 'vitest';
import {
  extractNexcoId,
  extractChapterId,
  isNexcoProfileUrl,
  isNexcoChapterUrl,
  isNexcoDomain,
  NEXCO_SELECTORS,
  NEXCO_URL_PATTERNS,
} from '../../../../../src/services/scraper/nexco/selectors.js';

describe('neXco Selectors', () => {
  describe('extractNexcoId', () => {
    it('should extract ID from standard member URL', () => {
      expect(extractNexcoId('https://www.nexco.com/members/john-doe')).toBe('john-doe');
      expect(extractNexcoId('https://nexcoglobal.com/member/jane_smith123')).toBe('jane_smith123');
    });

    it('should extract ID from member URL with query params', () => {
      expect(extractNexcoId('https://www.nexco.com/members/john-doe?tab=bio')).toBe('john-doe');
    });

    it('should return null for non-member URLs', () => {
      expect(extractNexcoId('https://www.nexco.com/about')).toBeNull();
      expect(extractNexcoId('https://www.nexco.com/chapters/boston')).toBeNull();
    });

    it('should return null for invalid URLs', () => {
      expect(extractNexcoId('not a url')).toBeNull();
      expect(extractNexcoId('https://example.com/members/john')).toBeNull();
    });
  });

  describe('extractChapterId', () => {
    it('should extract ID from chapter URL', () => {
      expect(extractChapterId('https://www.nexco.com/chapters/boston')).toBe('boston');
      expect(extractChapterId('https://nexcoglobal.com/chapter/nova-core')).toBe('nova-core');
    });

    it('should return null for non-chapter URLs', () => {
      expect(extractChapterId('https://www.nexco.com/members/john')).toBeNull();
      expect(extractChapterId('https://www.nexco.com/about')).toBeNull();
    });
  });

  describe('isNexcoProfileUrl', () => {
    it('should return true for valid member profile URLs', () => {
      expect(isNexcoProfileUrl('https://www.nexco.com/members/john-doe')).toBe(true);
      expect(isNexcoProfileUrl('https://nexcoglobal.com/member/jane')).toBe(true);
      expect(isNexcoProfileUrl('https://nexconetwork.com/members/user123')).toBe(true);
    });

    it('should return false for non-profile URLs', () => {
      expect(isNexcoProfileUrl('https://www.nexco.com/chapters/boston')).toBe(false);
      expect(isNexcoProfileUrl('https://www.nexco.com/about')).toBe(false);
      expect(isNexcoProfileUrl('https://linkedin.com/in/john')).toBe(false);
    });

    it('should return false for non-neXco domains', () => {
      expect(isNexcoProfileUrl('https://example.com/members/john')).toBe(false);
    });
  });

  describe('isNexcoChapterUrl', () => {
    it('should return true for valid chapter URLs', () => {
      expect(isNexcoChapterUrl('https://www.nexco.com/chapters/boston')).toBe(true);
      expect(isNexcoChapterUrl('https://nexcoglobal.com/chapter/nova-core')).toBe(true);
    });

    it('should return false for non-chapter URLs', () => {
      expect(isNexcoChapterUrl('https://www.nexco.com/members/john')).toBe(false);
      expect(isNexcoChapterUrl('https://linkedin.com/company/nexco')).toBe(false);
    });
  });

  describe('isNexcoDomain', () => {
    it('should return true for neXco domains', () => {
      expect(isNexcoDomain('https://www.nexco.com')).toBe(true);
      expect(isNexcoDomain('https://nexcoglobal.com/members')).toBe(true);
      expect(isNexcoDomain('https://nexconetwork.com/chapters/test')).toBe(true);
    });

    it('should return false for non-neXco domains', () => {
      expect(isNexcoDomain('https://linkedin.com')).toBe(false);
      expect(isNexcoDomain('https://example.com')).toBe(false);
    });

    it('should be case insensitive', () => {
      expect(isNexcoDomain('https://NEXCO.COM/members/test')).toBe(true);
      expect(isNexcoDomain('https://NexcoGlobal.com')).toBe(true);
    });
  });

  describe('NEXCO_SELECTORS', () => {
    it('should have auth selectors', () => {
      expect(NEXCO_SELECTORS.auth.loginForm).toBeDefined();
      expect(NEXCO_SELECTORS.auth.emailInput).toBeDefined();
      expect(NEXCO_SELECTORS.auth.passwordInput).toBeDefined();
      expect(NEXCO_SELECTORS.auth.submitButton).toBeDefined();
    });

    it('should have directory selectors', () => {
      expect(NEXCO_SELECTORS.directory.memberList).toBeDefined();
      expect(NEXCO_SELECTORS.directory.memberCard).toBeDefined();
      expect(NEXCO_SELECTORS.directory.pagination).toBeDefined();
    });

    it('should have profile selectors', () => {
      expect(NEXCO_SELECTORS.profile.container).toBeDefined();
      expect(NEXCO_SELECTORS.profile.name).toBeDefined();
      expect(NEXCO_SELECTORS.profile.company).toBeDefined();
      expect(NEXCO_SELECTORS.profile.email).toBeDefined();
      expect(NEXCO_SELECTORS.profile.phone).toBeDefined();
    });

    it('should have chapter selectors', () => {
      expect(NEXCO_SELECTORS.chapter.container).toBeDefined();
      expect(NEXCO_SELECTORS.chapter.name).toBeDefined();
      expect(NEXCO_SELECTORS.chapter.memberList).toBeDefined();
    });
  });

  describe('NEXCO_URL_PATTERNS', () => {
    it('should have base pattern', () => {
      expect(NEXCO_URL_PATTERNS.base).toBeInstanceOf(RegExp);
      expect(NEXCO_URL_PATTERNS.base.test('https://nexco.com')).toBe(true);
    });

    it('should have member profile pattern', () => {
      expect(NEXCO_URL_PATTERNS.memberProfile).toBeInstanceOf(RegExp);
      expect(NEXCO_URL_PATTERNS.memberProfile.test('/members/john-doe')).toBe(true);
      expect(NEXCO_URL_PATTERNS.memberProfile.test('/member/jane')).toBe(true);
    });

    it('should have chapter pattern', () => {
      expect(NEXCO_URL_PATTERNS.chapter).toBeInstanceOf(RegExp);
      expect(NEXCO_URL_PATTERNS.chapter.test('/chapters/boston')).toBe(true);
      expect(NEXCO_URL_PATTERNS.chapter.test('/chapter/nova')).toBe(true);
    });

    it('should have directory pattern', () => {
      expect(NEXCO_URL_PATTERNS.directory).toBeInstanceOf(RegExp);
      expect(NEXCO_URL_PATTERNS.directory.test('/directory')).toBe(true);
      expect(NEXCO_URL_PATTERNS.directory.test('/members')).toBe(true);
    });
  });
});
