import { describe, it, expect } from 'vitest';
import {
  validateMember,
  validateReferralCriteria,
  ValidationError,
  isValidTriggerType,
} from '../../../../src/domain/member/validation.js';

describe('member validation', () => {
  describe('validateMember', () => {
    it('should validate a complete valid member', () => {
      const input = {
        name: 'John Doe',
        businessName: 'Acme Corp',
        profession: 'Consultant',
        industry: 'Technology',
        linkedInUrl: 'https://linkedin.com/in/johndoe',
        website: 'https://example.com',
        email: 'john@example.com',
        phone: '555-1234',
        location: 'New York, NY',
        chapterRole: 'President',
        profileUrl: 'https://nexco.com/profile/123',
      };

      const result = validateMember(input);

      expect(result.name).toBe('John Doe');
      expect(result.businessName).toBe('Acme Corp');
      expect(result.profession).toBe('Consultant');
      expect(result.industry).toBe('Technology');
    });

    it('should validate a member with only required fields', () => {
      const input = {
        name: 'Jane Smith',
        businessName: 'Smith LLC',
        profession: 'Attorney',
      };

      const result = validateMember(input);

      expect(result.name).toBe('Jane Smith');
      expect(result.industry).toBeNull();
      expect(result.linkedInUrl).toBeNull();
    });

    it('should throw on missing name', () => {
      const input = {
        businessName: 'Acme Corp',
        profession: 'Consultant',
      };

      expect(() => validateMember(input)).toThrow(ValidationError);
      expect(() => validateMember(input)).toThrow('Name is required');
    });

    it('should throw on empty name', () => {
      const input = {
        name: '   ',
        businessName: 'Acme Corp',
        profession: 'Consultant',
      };

      expect(() => validateMember(input)).toThrow(ValidationError);
    });

    it('should throw on missing businessName', () => {
      const input = {
        name: 'John Doe',
        profession: 'Consultant',
      };

      expect(() => validateMember(input)).toThrow('Business name is required');
    });

    it('should throw on missing profession', () => {
      const input = {
        name: 'John Doe',
        businessName: 'Acme Corp',
      };

      expect(() => validateMember(input)).toThrow('Profession is required');
    });

    it('should throw on invalid email format', () => {
      const input = {
        name: 'John Doe',
        businessName: 'Acme Corp',
        profession: 'Consultant',
        email: 'invalid-email',
      };

      expect(() => validateMember(input)).toThrow('Invalid email format');
    });

    it('should throw on invalid LinkedIn URL', () => {
      const input = {
        name: 'John Doe',
        businessName: 'Acme Corp',
        profession: 'Consultant',
        linkedInUrl: 'https://facebook.com/johndoe',
      };

      expect(() => validateMember(input)).toThrow('LinkedIn URL must be a valid LinkedIn profile');
    });

    it('should throw on non-object input', () => {
      expect(() => validateMember(null)).toThrow('Member input must be an object');
      expect(() => validateMember('string')).toThrow('Member input must be an object');
      expect(() => validateMember(123)).toThrow('Member input must be an object');
    });

    it('should throw on wrong type for optional fields', () => {
      const input = {
        name: 'John Doe',
        businessName: 'Acme Corp',
        profession: 'Consultant',
        industry: 123, // Should be string
      };

      expect(() => validateMember(input)).toThrow('industry must be a string or null');
    });
  });

  describe('validateReferralCriteria', () => {
    it('should validate complete referral criteria', () => {
      const input = {
        keywords: ['finance', 'wealth management'],
        businessSizeMin: 1000000,
        businessSizeMax: 15000000,
        employeeCountMin: 20,
        employeeCountMax: 50,
        targetDemographics: ['business owners', 'executives'],
        referralLanguage: 'I know a financial advisor who...',
      };

      const result = validateReferralCriteria(input);

      expect(result.keywords).toEqual(['finance', 'wealth management']);
      expect(result.businessSizeMin).toBe(1000000);
      expect(result.targetDemographics).toEqual(['business owners', 'executives']);
    });

    it('should validate empty criteria', () => {
      const result = validateReferralCriteria({});
      expect(result).toEqual({});
    });

    it('should throw on non-array keywords', () => {
      const input = {
        keywords: 'not an array',
      };

      expect(() => validateReferralCriteria(input)).toThrow('Keywords must be an array');
    });

    it('should throw on non-string keyword items', () => {
      const input = {
        keywords: ['valid', 123],
      };

      expect(() => validateReferralCriteria(input)).toThrow('Each keyword must be a string');
    });

    it('should throw on non-numeric size fields', () => {
      const input = {
        businessSizeMin: 'million',
      };

      expect(() => validateReferralCriteria(input)).toThrow('businessSizeMin must be a number');
    });

    it('should throw on negative numbers', () => {
      const input = {
        employeeCountMin: -5,
      };

      expect(() => validateReferralCriteria(input)).toThrow('employeeCountMin must be non-negative');
    });

    it('should throw on non-object input', () => {
      expect(() => validateReferralCriteria(null)).toThrow(
        'Referral criteria input must be an object'
      );
    });
  });

  describe('isValidTriggerType', () => {
    it('should return true for valid trigger types', () => {
      expect(isValidTriggerType('job_change')).toBe(true);
      expect(isValidTriggerType('company_milestone')).toBe(true);
      expect(isValidTriggerType('life_event')).toBe(true);
      expect(isValidTriggerType('keyword_match')).toBe(true);
      expect(isValidTriggerType('age_based')).toBe(true);
    });

    it('should return false for invalid trigger types', () => {
      expect(isValidTriggerType('invalid')).toBe(false);
      expect(isValidTriggerType('')).toBe(false);
      expect(isValidTriggerType(null)).toBe(false);
      expect(isValidTriggerType(123)).toBe(false);
    });
  });
});
