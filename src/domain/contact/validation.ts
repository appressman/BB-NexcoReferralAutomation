/**
 * Contact validation utilities
 */

import {
  CreateContactInput,
  CreateContactEventInput,
  CONTACT_SOURCES,
  ContactSource,
  EVENT_TYPES,
  EventType,
} from './types.js';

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
 * Check if a value is a valid contact source
 */
export function isValidContactSource(value: unknown): value is ContactSource {
  return typeof value === 'string' && CONTACT_SOURCES.includes(value as ContactSource);
}

/**
 * Check if a value is a valid event type
 */
export function isValidEventType(value: unknown): value is EventType {
  return typeof value === 'string' && EVENT_TYPES.includes(value as EventType);
}

/**
 * Validate email format
 */
function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Validate LinkedIn URL format
 */
function isValidLinkedInUrl(url: string): boolean {
  return url.includes('linkedin.com');
}

/**
 * Validate and parse contact input
 */
export function validateContact(input: unknown): CreateContactInput {
  if (!input || typeof input !== 'object') {
    throw new ValidationError('Contact input must be an object');
  }

  const obj = input as Record<string, unknown>;

  // Required fields
  if (!isNonEmptyString(obj['name'])) {
    throw new ValidationError('Name is required and must be a non-empty string', 'name');
  }

  if (!isValidContactSource(obj['source'])) {
    throw new ValidationError(
      `Source must be one of: ${CONTACT_SOURCES.join(', ')}`,
      'source'
    );
  }

  // Optional string fields validation
  const optionalStringFields = [
    'firstName',
    'lastName',
    'email',
    'phone',
    'company',
    'jobTitle',
    'linkedInId',
    'linkedInUrl',
    'location',
    'sourceId',
  ] as const;

  for (const field of optionalStringFields) {
    const value = obj[field];
    if (value !== undefined && value !== null && typeof value !== 'string') {
      throw new ValidationError(`${field} must be a string or null`, field);
    }
  }

  // Validate email format if provided
  if (obj['email'] && typeof obj['email'] === 'string' && obj['email'].trim()) {
    if (!isValidEmail(obj['email'])) {
      throw new ValidationError('Invalid email format', 'email');
    }
  }

  // Validate LinkedIn URL if provided
  if (obj['linkedInUrl'] && typeof obj['linkedInUrl'] === 'string' && obj['linkedInUrl'].trim()) {
    if (!isValidLinkedInUrl(obj['linkedInUrl'])) {
      throw new ValidationError('LinkedIn URL must be a valid LinkedIn profile URL', 'linkedInUrl');
    }
  }

  // Validate estimated birth year if provided
  if (obj['estimatedBirthYear'] !== undefined && obj['estimatedBirthYear'] !== null) {
    if (typeof obj['estimatedBirthYear'] !== 'number' || !Number.isInteger(obj['estimatedBirthYear'])) {
      throw new ValidationError('Estimated birth year must be an integer', 'estimatedBirthYear');
    }
    const year = obj['estimatedBirthYear'];
    if (year < 1900 || year > new Date().getFullYear()) {
      throw new ValidationError('Estimated birth year must be between 1900 and current year', 'estimatedBirthYear');
    }
  }

  // Validate metadata if provided
  if (obj['metadata'] !== undefined && obj['metadata'] !== null) {
    if (typeof obj['metadata'] !== 'object' || Array.isArray(obj['metadata'])) {
      throw new ValidationError('Metadata must be an object', 'metadata');
    }
  }

  return {
    name: obj['name'] as string,
    firstName: (obj['firstName'] as string) ?? null,
    lastName: (obj['lastName'] as string) ?? null,
    email: (obj['email'] as string) ?? null,
    phone: (obj['phone'] as string) ?? null,
    company: (obj['company'] as string) ?? null,
    jobTitle: (obj['jobTitle'] as string) ?? null,
    linkedInId: (obj['linkedInId'] as string) ?? null,
    linkedInUrl: (obj['linkedInUrl'] as string) ?? null,
    estimatedBirthYear: (obj['estimatedBirthYear'] as number) ?? null,
    location: (obj['location'] as string) ?? null,
    source: obj['source'] as ContactSource,
    sourceId: (obj['sourceId'] as string) ?? null,
    metadata: (obj['metadata'] as Record<string, unknown>) ?? {},
    lastInteractionAt: obj['lastInteractionAt'] instanceof Date ? obj['lastInteractionAt'] : null,
  };
}

/**
 * Validate and parse contact event input
 */
export function validateContactEvent(input: unknown): CreateContactEventInput {
  if (!input || typeof input !== 'object') {
    throw new ValidationError('Contact event input must be an object');
  }

  const obj = input as Record<string, unknown>;

  // Required fields
  if (!isNonEmptyString(obj['contactId'])) {
    throw new ValidationError('Contact ID is required', 'contactId');
  }

  if (!isValidEventType(obj['eventType'])) {
    throw new ValidationError(
      `Event type must be one of: ${EVENT_TYPES.join(', ')}`,
      'eventType'
    );
  }

  if (!(obj['eventDate'] instanceof Date)) {
    throw new ValidationError('Event date is required and must be a Date', 'eventDate');
  }

  // Optional fields validation
  if (obj['title'] !== undefined && obj['title'] !== null && typeof obj['title'] !== 'string') {
    throw new ValidationError('Title must be a string', 'title');
  }

  if (obj['description'] !== undefined && obj['description'] !== null && typeof obj['description'] !== 'string') {
    throw new ValidationError('Description must be a string', 'description');
  }

  if (obj['source'] !== undefined && obj['source'] !== null && typeof obj['source'] !== 'string') {
    throw new ValidationError('Source must be a string', 'source');
  }

  if (obj['rawData'] !== undefined && obj['rawData'] !== null) {
    if (typeof obj['rawData'] !== 'object' || Array.isArray(obj['rawData'])) {
      throw new ValidationError('Raw data must be an object', 'rawData');
    }
  }

  return {
    contactId: obj['contactId'] as string,
    eventType: obj['eventType'] as EventType,
    eventDate: obj['eventDate'] as Date,
    title: (obj['title'] as string) ?? null,
    description: (obj['description'] as string) ?? null,
    rawData: (obj['rawData'] as Record<string, unknown>) ?? null,
    source: (obj['source'] as string) ?? null,
    detectedAt: obj['detectedAt'] instanceof Date ? obj['detectedAt'] : new Date(),
  };
}
