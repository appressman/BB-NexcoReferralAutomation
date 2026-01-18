/**
 * Contact deduplication utilities
 */

import type { Contact, CreateContactInput } from './types.js';

/**
 * Normalize a contact name for comparison
 */
export function normalizeContactName(name: string): string {
  if (!name) return '';
  return name
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/[^\w\s]/g, '');
}

/**
 * Calculate similarity between two names (0-1)
 */
export function calculateNameSimilarity(name1: string, name2: string): number {
  const normalized1 = normalizeContactName(name1);
  const normalized2 = normalizeContactName(name2);

  // Handle empty strings first
  if (!normalized1 || !normalized2) return 0.0;
  if (normalized1 === normalized2) return 1.0;

  const tokens1 = new Set(normalized1.split(' '));
  const tokens2 = new Set(normalized2.split(' '));

  // Calculate Jaccard similarity
  const intersection = new Set([...tokens1].filter((x) => tokens2.has(x)));
  const union = new Set([...tokens1, ...tokens2]);

  if (union.size === 0) return 0.0;

  return intersection.size / union.size;
}

export interface DuplicateCheckResult {
  isDuplicate: boolean;
  confidence: number;
  reason: string;
}

/**
 * Check if a contact input is a potential duplicate of an existing contact
 */
export function isDuplicateCandidate(
  existing: Contact,
  input: CreateContactInput
): DuplicateCheckResult {
  // Check LinkedIn ID - exact match is definitive
  if (input.linkedInId && existing.linkedInId === input.linkedInId) {
    return {
      isDuplicate: true,
      confidence: 1.0,
      reason: 'Exact LinkedIn ID match',
    };
  }

  // Check email - exact match is very strong
  if (input.email && existing.email && input.email.toLowerCase() === existing.email.toLowerCase()) {
    return {
      isDuplicate: true,
      confidence: 0.95,
      reason: 'Exact email match',
    };
  }

  // Check name + company combination
  if (input.company && existing.company) {
    const nameSimilarity = calculateNameSimilarity(input.name, existing.name);
    const companySimilarity = calculateNameSimilarity(input.company, existing.company);

    if (nameSimilarity > 0.8 && companySimilarity > 0.8) {
      return {
        isDuplicate: true,
        confidence: 0.8,
        reason: 'Name and company match',
      };
    }
  }

  // Check just name similarity (weaker signal)
  const nameSimilarity = calculateNameSimilarity(input.name, existing.name);
  if (nameSimilarity > 0.9) {
    return {
      isDuplicate: true,
      confidence: 0.5,
      reason: 'Similar name',
    };
  }

  return {
    isDuplicate: false,
    confidence: 0,
    reason: 'No match found',
  };
}

/**
 * Find the best match among potential duplicates
 */
export function findBestMatch(
  candidates: Contact[],
  input: CreateContactInput
): { contact: Contact; result: DuplicateCheckResult } | null {
  let bestMatch: { contact: Contact; result: DuplicateCheckResult } | null = null;

  for (const contact of candidates) {
    const result = isDuplicateCandidate(contact, input);
    if (result.isDuplicate) {
      if (!bestMatch || result.confidence > bestMatch.result.confidence) {
        bestMatch = { contact, result };
      }
    }
  }

  return bestMatch;
}
