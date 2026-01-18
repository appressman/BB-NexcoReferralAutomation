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

/**
 * Find potential duplicates for a contact among existing contacts
 */
export function findDuplicateContacts(
  contacts: Contact[],
  input: CreateContactInput
): { contact: Contact; confidence: number }[] {
  const duplicates: { contact: Contact; confidence: number }[] = [];

  for (const contact of contacts) {
    const result = isDuplicateCandidate(contact, input);
    if (result.isDuplicate) {
      duplicates.push({ contact, confidence: result.confidence });
    }
  }

  // Sort by confidence descending
  return duplicates.sort((a, b) => b.confidence - a.confidence);
}

/**
 * Calculate overall similarity between two contact data objects
 */
export function calculateOverallSimilarity(
  data1: { name: string; email?: string | null; company?: string | null; linkedInUrl?: string | null },
  data2: { name: string; email?: string | null; company?: string | null; linkedInUrl?: string | null }
): number {
  // Exact LinkedIn URL match
  if (data1.linkedInUrl && data2.linkedInUrl && data1.linkedInUrl === data2.linkedInUrl) {
    return 1.0;
  }

  // Exact email match
  if (data1.email && data2.email && data1.email.toLowerCase() === data2.email.toLowerCase()) {
    return 1.0;
  }

  // Calculate weighted similarity
  let totalWeight = 0;
  let weightedSimilarity = 0;

  // Name similarity (weight: 0.5)
  const nameSim = calculateNameSimilarity(data1.name, data2.name);
  weightedSimilarity += nameSim * 0.5;
  totalWeight += 0.5;

  // Company similarity (weight: 0.3)
  if (data1.company && data2.company) {
    const companySim = calculateNameSimilarity(data1.company, data2.company);
    weightedSimilarity += companySim * 0.3;
    totalWeight += 0.3;
  }

  // Normalize by actual weights used
  return totalWeight > 0 ? weightedSimilarity / totalWeight : 0;
}
