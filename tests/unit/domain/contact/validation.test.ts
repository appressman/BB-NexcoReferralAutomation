import { describe, it, expect } from 'vitest';
import {
  validateContact,
  validateContactEvent,
  isValidContactSource,
  isValidEventType,
  ValidationError,
} from '../../../../src/domain/contact/validation.js';

describe('contact validation', () => {
  describe('validateContact', () => {
    it('should validate a complete valid contact', () => {
      const input = {
        name: 'John Doe',
        firstName: 'John',
        lastName: 'Doe',
        email: 'john@example.com',
        phone: '555-1234',
        company: 'Acme Corp',
        jobTitle: 'CEO',
        linkedInId: 'johndoe123',
        linkedInUrl: 'https://linkedin.com/in/johndoe',
        estimatedBirthYear: 1980,
        location: 'New York, NY',
        source: 'linkedin',
        sourceId: 'li-123',
        metadata: { profileViews: 100 },
      };

      const result = validateContact(input);

      expect(result.name).toBe('John Doe');
      expect(result.firstName).toBe('John');
      expect(result.source).toBe('linkedin');
      expect(result.metadata).toEqual({ profileViews: 100 });
    });

    it('should validate a contact with only required fields', () => {
      const input = {
        name: 'Jane Smith',
        source: 'manual',
      };

      const result = validateContact(input);

      expect(result.name).toBe('Jane Smith');
      expect(result.source).toBe('manual');
      expect(result.email).toBeNull();
      expect(result.company).toBeNull();
      expect(result.metadata).toEqual({});
    });

    it('should validate all source types', () => {
      const sources = ['linkedin', 'crm', 'manual', 'news', 'nexco'];
      for (const source of sources) {
        const result = validateContact({ name: 'Test', source });
        expect(result.source).toBe(source);
      }
    });

    it('should throw on missing name', () => {
      const input = { source: 'manual' };
      expect(() => validateContact(input)).toThrow(ValidationError);
      expect(() => validateContact(input)).toThrow('Name is required');
    });

    it('should throw on invalid source', () => {
      const input = { name: 'Test', source: 'invalid' };
      expect(() => validateContact(input)).toThrow(ValidationError);
      expect(() => validateContact(input)).toThrow('Source must be one of');
    });

    it('should throw on invalid email format', () => {
      const input = {
        name: 'Test',
        source: 'manual',
        email: 'invalid-email',
      };
      expect(() => validateContact(input)).toThrow('Invalid email format');
    });

    it('should throw on invalid LinkedIn URL', () => {
      const input = {
        name: 'Test',
        source: 'manual',
        linkedInUrl: 'https://facebook.com/johndoe',
      };
      expect(() => validateContact(input)).toThrow('LinkedIn URL must be a valid LinkedIn profile');
    });

    it('should throw on invalid birth year', () => {
      const input = {
        name: 'Test',
        source: 'manual',
        estimatedBirthYear: 1800,
      };
      expect(() => validateContact(input)).toThrow('Estimated birth year must be between');
    });

    it('should throw on non-integer birth year', () => {
      const input = {
        name: 'Test',
        source: 'manual',
        estimatedBirthYear: 1980.5,
      };
      expect(() => validateContact(input)).toThrow('Estimated birth year must be an integer');
    });

    it('should throw on non-object metadata', () => {
      const input = {
        name: 'Test',
        source: 'manual',
        metadata: 'not an object',
      };
      expect(() => validateContact(input)).toThrow('Metadata must be an object');
    });

    it('should throw on array metadata', () => {
      const input = {
        name: 'Test',
        source: 'manual',
        metadata: ['array'],
      };
      expect(() => validateContact(input)).toThrow('Metadata must be an object');
    });

    it('should throw on non-object input', () => {
      expect(() => validateContact(null)).toThrow('Contact input must be an object');
      expect(() => validateContact('string')).toThrow('Contact input must be an object');
    });
  });

  describe('validateContactEvent', () => {
    it('should validate a complete valid event', () => {
      const input = {
        contactId: 'contact-123',
        eventType: 'job_change',
        eventDate: new Date('2024-01-15'),
        title: 'New Job',
        description: 'Started new position',
        rawData: { previousJob: 'Developer' },
        source: 'linkedin',
      };

      const result = validateContactEvent(input);

      expect(result.contactId).toBe('contact-123');
      expect(result.eventType).toBe('job_change');
      expect(result.title).toBe('New Job');
      expect(result.rawData).toEqual({ previousJob: 'Developer' });
    });

    it('should validate an event with only required fields', () => {
      const input = {
        contactId: 'contact-123',
        eventType: 'promotion',
        eventDate: new Date(),
      };

      const result = validateContactEvent(input);

      expect(result.contactId).toBe('contact-123');
      expect(result.eventType).toBe('promotion');
      expect(result.title).toBeNull();
      expect(result.description).toBeNull();
      expect(result.detectedAt).toBeInstanceOf(Date);
    });

    it('should validate all event types', () => {
      const eventTypes = [
        'job_change',
        'promotion',
        'company_news',
        'birthday',
        'anniversary',
        'post',
        'milestone',
        'custom',
      ];
      for (const eventType of eventTypes) {
        const result = validateContactEvent({
          contactId: 'test',
          eventType,
          eventDate: new Date(),
        });
        expect(result.eventType).toBe(eventType);
      }
    });

    it('should throw on missing contactId', () => {
      const input = {
        eventType: 'job_change',
        eventDate: new Date(),
      };
      expect(() => validateContactEvent(input)).toThrow('Contact ID is required');
    });

    it('should throw on invalid eventType', () => {
      const input = {
        contactId: 'test',
        eventType: 'invalid',
        eventDate: new Date(),
      };
      expect(() => validateContactEvent(input)).toThrow('Event type must be one of');
    });

    it('should throw on missing eventDate', () => {
      const input = {
        contactId: 'test',
        eventType: 'job_change',
      };
      expect(() => validateContactEvent(input)).toThrow('Event date is required');
    });

    it('should throw on non-Date eventDate', () => {
      const input = {
        contactId: 'test',
        eventType: 'job_change',
        eventDate: '2024-01-15',
      };
      expect(() => validateContactEvent(input)).toThrow('Event date is required and must be a Date');
    });

    it('should throw on non-object input', () => {
      expect(() => validateContactEvent(null)).toThrow('Contact event input must be an object');
    });
  });

  describe('isValidContactSource', () => {
    it('should return true for valid sources', () => {
      expect(isValidContactSource('linkedin')).toBe(true);
      expect(isValidContactSource('crm')).toBe(true);
      expect(isValidContactSource('manual')).toBe(true);
      expect(isValidContactSource('news')).toBe(true);
      expect(isValidContactSource('nexco')).toBe(true);
    });

    it('should return false for invalid sources', () => {
      expect(isValidContactSource('invalid')).toBe(false);
      expect(isValidContactSource('')).toBe(false);
      expect(isValidContactSource(null)).toBe(false);
      expect(isValidContactSource(123)).toBe(false);
    });
  });

  describe('isValidEventType', () => {
    it('should return true for valid event types', () => {
      expect(isValidEventType('job_change')).toBe(true);
      expect(isValidEventType('promotion')).toBe(true);
      expect(isValidEventType('milestone')).toBe(true);
    });

    it('should return false for invalid event types', () => {
      expect(isValidEventType('invalid')).toBe(false);
      expect(isValidEventType('')).toBe(false);
      expect(isValidEventType(null)).toBe(false);
    });
  });
});
