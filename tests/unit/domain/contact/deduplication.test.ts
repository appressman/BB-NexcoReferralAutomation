import { describe, it, expect } from 'vitest';
import {
  normalizeContactName,
  calculateNameSimilarity,
  isDuplicateCandidate,
  findBestMatch,
} from '../../../../src/domain/contact/deduplication.js';
import type { Contact, CreateContactInput } from '../../../../src/domain/contact/types.js';

describe('contact deduplication', () => {
  describe('normalizeContactName', () => {
    it('should lowercase and trim names', () => {
      expect(normalizeContactName('  John Doe  ')).toBe('john doe');
    });

    it('should collapse multiple spaces', () => {
      expect(normalizeContactName('John    Doe')).toBe('john doe');
    });

    it('should remove special characters', () => {
      expect(normalizeContactName("John O'Brien-Smith")).toBe('john obriensmith');
    });

    it('should handle empty strings', () => {
      expect(normalizeContactName('')).toBe('');
    });

    it('should handle undefined/null like values', () => {
      expect(normalizeContactName(null as unknown as string)).toBe('');
    });
  });

  describe('calculateNameSimilarity', () => {
    it('should return 1.0 for identical names', () => {
      expect(calculateNameSimilarity('John Doe', 'John Doe')).toBe(1.0);
    });

    it('should return 1.0 for names that normalize to the same value', () => {
      expect(calculateNameSimilarity('John Doe', 'john doe')).toBe(1.0);
      expect(calculateNameSimilarity('  John  Doe  ', 'John Doe')).toBe(1.0);
    });

    it('should return 0.0 for completely different names', () => {
      expect(calculateNameSimilarity('John Doe', 'Jane Smith')).toBe(0.0);
    });

    it('should return partial similarity for overlapping names', () => {
      // "John Doe" and "John Smith" share "john"
      const similarity = calculateNameSimilarity('John Doe', 'John Smith');
      expect(similarity).toBeGreaterThan(0);
      expect(similarity).toBeLessThan(1);
    });

    it('should handle empty strings', () => {
      expect(calculateNameSimilarity('', 'John')).toBe(0.0);
      expect(calculateNameSimilarity('John', '')).toBe(0.0);
      expect(calculateNameSimilarity('', '')).toBe(0.0);
    });
  });

  describe('isDuplicateCandidate', () => {
    const createExistingContact = (overrides: Partial<Contact> = {}): Contact => ({
      id: 'contact-123',
      name: 'John Doe',
      firstName: 'John',
      lastName: 'Doe',
      email: 'john@example.com',
      phone: null,
      company: 'Acme Corp',
      jobTitle: 'CEO',
      linkedInId: 'johndoe123',
      linkedInUrl: 'https://linkedin.com/in/johndoe',
      estimatedBirthYear: null,
      location: null,
      source: 'linkedin',
      sourceId: null,
      metadata: {},
      lastInteractionAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      ...overrides,
    });

    const createInput = (overrides: Partial<CreateContactInput> = {}): CreateContactInput => ({
      name: 'John Doe',
      source: 'linkedin',
      ...overrides,
    });

    it('should match on exact LinkedIn ID', () => {
      const existing = createExistingContact({ linkedInId: 'abc123' });
      const input = createInput({ linkedInId: 'abc123' });

      const result = isDuplicateCandidate(existing, input);

      expect(result.isDuplicate).toBe(true);
      expect(result.confidence).toBe(1.0);
      expect(result.reason).toContain('LinkedIn ID');
    });

    it('should match on exact email', () => {
      const existing = createExistingContact({ email: 'test@example.com', linkedInId: null });
      const input = createInput({ email: 'TEST@EXAMPLE.COM', linkedInId: undefined });

      const result = isDuplicateCandidate(existing, input);

      expect(result.isDuplicate).toBe(true);
      expect(result.confidence).toBe(0.95);
      expect(result.reason).toContain('email');
    });

    it('should match on name and company', () => {
      const existing = createExistingContact({ linkedInId: null, email: null });
      const input = createInput({
        name: 'John Doe',
        company: 'Acme Corp',
      });

      const result = isDuplicateCandidate(existing, input);

      expect(result.isDuplicate).toBe(true);
      expect(result.confidence).toBe(0.8);
      expect(result.reason).toContain('Name and company');
    });

    it('should match on similar name only', () => {
      const existing = createExistingContact({ linkedInId: null, email: null, company: null });
      const input = createInput({
        name: 'John Doe',
        company: undefined,
      });

      const result = isDuplicateCandidate(existing, input);

      expect(result.isDuplicate).toBe(true);
      expect(result.confidence).toBe(0.5);
      expect(result.reason).toContain('Similar name');
    });

    it('should not match completely different contacts', () => {
      const existing = createExistingContact({ linkedInId: null, email: null, company: null });
      const input = createInput({
        name: 'Jane Smith',
        company: 'Different Corp',
      });

      const result = isDuplicateCandidate(existing, input);

      expect(result.isDuplicate).toBe(false);
      expect(result.confidence).toBe(0);
    });
  });

  describe('findBestMatch', () => {
    const createContact = (name: string, linkedInId?: string): Contact => ({
      id: `contact-${name}`,
      name,
      firstName: null,
      lastName: null,
      email: null,
      phone: null,
      company: null,
      jobTitle: null,
      linkedInId: linkedInId ?? null,
      linkedInUrl: null,
      estimatedBirthYear: null,
      location: null,
      source: 'manual',
      sourceId: null,
      metadata: {},
      lastInteractionAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    it('should find the best match by confidence', () => {
      const candidates = [
        createContact('John Doe'), // Similar name only - 0.5 confidence
        createContact('John Doe', 'exact-id'), // LinkedIn match - 1.0 confidence
      ];

      const input: CreateContactInput = {
        name: 'John Doe',
        linkedInId: 'exact-id',
        source: 'linkedin',
      };

      const result = findBestMatch(candidates, input);

      expect(result).not.toBeNull();
      expect(result!.contact.linkedInId).toBe('exact-id');
      expect(result!.result.confidence).toBe(1.0);
    });

    it('should return null when no matches found', () => {
      const candidates = [createContact('Jane Smith'), createContact('Bob Johnson')];

      const input: CreateContactInput = {
        name: 'Alice Williams',
        source: 'manual',
      };

      const result = findBestMatch(candidates, input);

      expect(result).toBeNull();
    });

    it('should return null for empty candidates', () => {
      const input: CreateContactInput = {
        name: 'John Doe',
        source: 'manual',
      };

      const result = findBestMatch([], input);

      expect(result).toBeNull();
    });
  });
});
