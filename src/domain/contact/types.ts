/**
 * Contact domain types
 */

export const CONTACT_SOURCES = ['linkedin', 'crm', 'manual', 'news', 'nexco'] as const;
export type ContactSource = (typeof CONTACT_SOURCES)[number];

export const EVENT_TYPES = [
  'job_change',
  'promotion',
  'company_news',
  'birthday',
  'anniversary',
  'post',
  'milestone',
  'custom',
] as const;
export type EventType = (typeof EVENT_TYPES)[number];

/**
 * Contact entity
 */
export interface Contact {
  id: string;
  name: string;
  firstName: string | null;
  lastName: string | null;
  email: string | null;
  phone: string | null;
  company: string | null;
  jobTitle: string | null;
  linkedInId: string | null;
  linkedInUrl: string | null;
  estimatedBirthYear: number | null;
  location: string | null;
  source: ContactSource;
  sourceId: string | null;
  metadata: Record<string, unknown>;
  lastInteractionAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Contact event entity
 */
export interface ContactEvent {
  id: string;
  contactId: string;
  eventType: EventType;
  eventDate: Date;
  title: string | null;
  description: string | null;
  rawData: Record<string, unknown> | null;
  source: string | null;
  detectedAt: Date;
  createdAt: Date;
}

/**
 * Input for creating a contact
 */
export interface CreateContactInput {
  name: string;
  firstName?: string | null;
  lastName?: string | null;
  email?: string | null;
  phone?: string | null;
  company?: string | null;
  jobTitle?: string | null;
  linkedInId?: string | null;
  linkedInUrl?: string | null;
  estimatedBirthYear?: number | null;
  location?: string | null;
  source: ContactSource;
  sourceId?: string | null;
  metadata?: Record<string, unknown>;
  lastInteractionAt?: Date | null;
}

/**
 * Input for updating a contact
 */
export interface UpdateContactInput {
  name?: string;
  firstName?: string | null;
  lastName?: string | null;
  email?: string | null;
  phone?: string | null;
  company?: string | null;
  jobTitle?: string | null;
  linkedInId?: string | null;
  linkedInUrl?: string | null;
  estimatedBirthYear?: number | null;
  location?: string | null;
  source?: ContactSource;
  sourceId?: string | null;
  metadata?: Record<string, unknown>;
  lastInteractionAt?: Date | null;
}

/**
 * Input for creating a contact event
 */
export interface CreateContactEventInput {
  contactId: string;
  eventType: EventType;
  eventDate: Date;
  title?: string | null;
  description?: string | null;
  rawData?: Record<string, unknown> | null;
  source?: string | null;
  detectedAt?: Date;
}

/**
 * Contact with events included
 */
export interface ContactWithEvents extends Contact {
  events: ContactEvent[];
}
