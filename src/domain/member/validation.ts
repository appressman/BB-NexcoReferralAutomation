/**
 * Member validation utilities
 */

import { CreateMemberInput, ReferralCriteriaInput, TRIGGER_TYPES, TriggerType } from './types.js';

export class ValidationError extends Error {
  constructor(
    message: string,
    public field?: string
  ) {
    super(message);
    this.name = 'ValidationError';
  }
}

/**
 * Check if a value is a non-empty string
 */
function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

/**
 * Check if a value is a valid trigger type
 */
export function isValidTriggerType(value: unknown): value is TriggerType {
  return typeof value === 'string' && TRIGGER_TYPES.includes(value as TriggerType);
}

/**
 * Validate and parse member input
 */
export function validateMember(input: unknown): CreateMemberInput {
  if (!input || typeof input !== 'object') {
    throw new ValidationError('Member input must be an object');
  }

  const obj = input as Record<string, unknown>;

  // Required fields
  if (!isNonEmptyString(obj['name'])) {
    throw new ValidationError('Name is required and must be a non-empty string', 'name');
  }

  if (!isNonEmptyString(obj['businessName'])) {
    throw new ValidationError(
      'Business name is required and must be a non-empty string',
      'businessName'
    );
  }

  if (!isNonEmptyString(obj['profession'])) {
    throw new ValidationError('Profession is required and must be a non-empty string', 'profession');
  }

  // Optional string fields
  const optionalStringFields = [
    'industry',
    'linkedInUrl',
    'website',
    'email',
    'phone',
    'location',
    'chapterRole',
    'profileUrl',
  ] as const;

  for (const field of optionalStringFields) {
    const value = obj[field];
    if (value !== undefined && value !== null && typeof value !== 'string') {
      throw new ValidationError(`${field} must be a string or null`, field);
    }
  }

  // Validate email format if provided
  if (obj['email'] && typeof obj['email'] === 'string') {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(obj['email'])) {
      throw new ValidationError('Invalid email format', 'email');
    }
  }

  // Validate LinkedIn URL if provided
  if (obj['linkedInUrl'] && typeof obj['linkedInUrl'] === 'string') {
    if (!obj['linkedInUrl'].includes('linkedin.com')) {
      throw new ValidationError('LinkedIn URL must be a valid LinkedIn profile URL', 'linkedInUrl');
    }
  }

  return {
    name: obj['name'] as string,
    businessName: obj['businessName'] as string,
    profession: obj['profession'] as string,
    industry: (obj['industry'] as string) ?? null,
    linkedInUrl: (obj['linkedInUrl'] as string) ?? null,
    website: (obj['website'] as string) ?? null,
    email: (obj['email'] as string) ?? null,
    phone: (obj['phone'] as string) ?? null,
    location: (obj['location'] as string) ?? null,
    chapterRole: (obj['chapterRole'] as string) ?? null,
    profileUrl: (obj['profileUrl'] as string) ?? null,
  };
}

/**
 * Validate referral criteria input
 */
export function validateReferralCriteria(input: unknown): ReferralCriteriaInput {
  if (!input || typeof input !== 'object') {
    throw new ValidationError('Referral criteria input must be an object');
  }

  const obj = input as Record<string, unknown>;
  const result: ReferralCriteriaInput = {};

  // Validate keywords array
  if (obj['keywords'] !== undefined) {
    if (!Array.isArray(obj['keywords'])) {
      throw new ValidationError('Keywords must be an array', 'keywords');
    }
    for (const keyword of obj['keywords']) {
      if (typeof keyword !== 'string') {
        throw new ValidationError('Each keyword must be a string', 'keywords');
      }
    }
    result.keywords = obj['keywords'] as string[];
  }

  // Validate numeric fields
  const numericFields = [
    'businessSizeMin',
    'businessSizeMax',
    'employeeCountMin',
    'employeeCountMax',
  ] as const;

  for (const field of numericFields) {
    const value = obj[field];
    if (value !== undefined && value !== null) {
      if (typeof value !== 'number' || !Number.isFinite(value)) {
        throw new ValidationError(`${field} must be a number`, field);
      }
      if (value < 0) {
        throw new ValidationError(`${field} must be non-negative`, field);
      }
      result[field] = value;
    }
  }

  // Validate target demographics array
  if (obj['targetDemographics'] !== undefined) {
    if (!Array.isArray(obj['targetDemographics'])) {
      throw new ValidationError('Target demographics must be an array', 'targetDemographics');
    }
    for (const demo of obj['targetDemographics']) {
      if (typeof demo !== 'string') {
        throw new ValidationError('Each demographic must be a string', 'targetDemographics');
      }
    }
    result.targetDemographics = obj['targetDemographics'] as string[];
  }

  // Validate referral language
  if (obj['referralLanguage'] !== undefined && obj['referralLanguage'] !== null) {
    if (typeof obj['referralLanguage'] !== 'string') {
      throw new ValidationError('Referral language must be a string', 'referralLanguage');
    }
    result.referralLanguage = obj['referralLanguage'];
  }

  return result;
}
