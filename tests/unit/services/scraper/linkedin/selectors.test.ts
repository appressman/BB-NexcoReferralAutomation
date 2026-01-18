import { describe, it, expect } from 'vitest';
import {
  extractLinkedInId,
  isLinkedInProfileUrl,
  getPublicProfileUrl,
  LINKEDIN_SELECTORS,
  LINKEDIN_URL_PATTERNS,
} from '../../../../../src/services/scraper/linkedin/selectors.js';

describe('LinkedIn Selectors', () => {
  describe('extractLinkedInId', () => {
    it('should extract ID from standard profile URL', () => {
      expect(extractLinkedInId('https://www.linkedin.com/in/johndoe/')).toBe('johndoe');
      expect(extractLinkedInId('https://linkedin.com/in/jane-smith')).toBe('jane-smith');
    });

    it('should extract ID with numbers and special characters', () => {
      expect(extractLinkedInId('https://www.linkedin.com/in/john-doe-123/')).toBe('john-doe-123');
      expect(extractLinkedInId('https://www.linkedin.com/in/user_name%20123')).toBe(
        'user_name%20123'
      );
    });

    it('should extract ID from public profile URL', () => {
      expect(extractLinkedInId('https://www.linkedin.com/pub/john-doe/123/456/789')).toBe(
        'john-doe'
      );
    });

    it('should return null for invalid URLs', () => {
      expect(extractLinkedInId('https://example.com/in/johndoe/')).toBeNull();
      expect(extractLinkedInId('https://www.linkedin.com/company/acme/')).toBeNull();
      expect(extractLinkedInId('not a url')).toBeNull();
    });

    it('should return null for company pages', () => {
      expect(extractLinkedInId('https://www.linkedin.com/company/google/')).toBeNull();
    });
  });

  describe('isLinkedInProfileUrl', () => {
    it('should return true for valid profile URLs', () => {
      expect(isLinkedInProfileUrl('https://www.linkedin.com/in/johndoe/')).toBe(true);
      expect(isLinkedInProfileUrl('https://linkedin.com/in/jane-smith')).toBe(true);
      expect(isLinkedInProfileUrl('https://www.linkedin.com/pub/john/1/2/3')).toBe(true);
    });

    it('should return false for non-profile URLs', () => {
      expect(isLinkedInProfileUrl('https://www.linkedin.com/company/google/')).toBe(false);
      expect(isLinkedInProfileUrl('https://www.linkedin.com/jobs/')).toBe(false);
      expect(isLinkedInProfileUrl('https://example.com/in/johndoe/')).toBe(false);
    });

    it('should return false for invalid URLs', () => {
      expect(isLinkedInProfileUrl('')).toBe(false);
      expect(isLinkedInProfileUrl('not a url')).toBe(false);
    });
  });

  describe('getPublicProfileUrl', () => {
    it('should generate correct URL', () => {
      expect(getPublicProfileUrl('johndoe')).toBe('https://www.linkedin.com/in/johndoe/');
      expect(getPublicProfileUrl('jane-smith')).toBe('https://www.linkedin.com/in/jane-smith/');
    });
  });

  describe('LINKEDIN_SELECTORS', () => {
    it('should have auth wall selectors', () => {
      expect(LINKEDIN_SELECTORS.authWall.modalContainer).toBeDefined();
      expect(LINKEDIN_SELECTORS.authWall.modalDismissButton).toBeDefined();
      expect(LINKEDIN_SELECTORS.authWall.authWallOverlay).toBeDefined();
    });

    it('should have profile selectors', () => {
      expect(LINKEDIN_SELECTORS.profile.profileCard).toBeDefined();
      expect(LINKEDIN_SELECTORS.profile.nameHeading).toBeDefined();
      expect(LINKEDIN_SELECTORS.profile.headline).toBeDefined();
      expect(LINKEDIN_SELECTORS.profile.experienceSection).toBeDefined();
      expect(LINKEDIN_SELECTORS.profile.educationSection).toBeDefined();
    });
  });

  describe('LINKEDIN_URL_PATTERNS', () => {
    it('should have profile pattern', () => {
      expect(LINKEDIN_URL_PATTERNS.profile).toBeInstanceOf(RegExp);
      expect(LINKEDIN_URL_PATTERNS.profile.test('https://linkedin.com/in/john')).toBe(true);
    });

    it('should have company pattern', () => {
      expect(LINKEDIN_URL_PATTERNS.companyPage).toBeInstanceOf(RegExp);
      expect(LINKEDIN_URL_PATTERNS.companyPage.test('https://linkedin.com/company/google')).toBe(
        true
      );
    });
  });
});
