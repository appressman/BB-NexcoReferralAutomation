/**
 * Contact database schema
 */

import { sqliteTable, text, integer, index, uniqueIndex } from 'drizzle-orm/sqlite-core';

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
 * Contacts table - stores people in your network
 */
export const contacts = sqliteTable(
  'contacts',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    firstName: text('first_name'),
    lastName: text('last_name'),
    email: text('email'),
    phone: text('phone'),
    company: text('company'),
    jobTitle: text('job_title'),
    linkedInId: text('linkedin_id').unique(),
    linkedInUrl: text('linkedin_url'),
    estimatedBirthYear: integer('estimated_birth_year'),
    location: text('location'),
    source: text('source').notNull(), // linkedin, crm, manual, news, nexco
    sourceId: text('source_id'),
    metadata: text('metadata'), // JSON object
    lastInteractionAt: integer('last_interaction_at', { mode: 'timestamp' }),
    createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
    updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull(),
  },
  (table) => [
    uniqueIndex('idx_contacts_linkedin_id').on(table.linkedInId),
    index('idx_contacts_email').on(table.email),
    index('idx_contacts_source').on(table.source),
    index('idx_contacts_name').on(table.name),
  ]
);

/**
 * Contact events table - tracks events/changes for contacts
 */
export const contactEvents = sqliteTable(
  'contact_events',
  {
    id: text('id').primaryKey(),
    contactId: text('contact_id')
      .notNull()
      .references(() => contacts.id, { onDelete: 'cascade' }),
    eventType: text('event_type').notNull(), // job_change, promotion, company_news, etc.
    eventDate: integer('event_date', { mode: 'timestamp' }).notNull(),
    title: text('title'),
    description: text('description'),
    rawData: text('raw_data'), // JSON
    source: text('source'),
    detectedAt: integer('detected_at', { mode: 'timestamp' }).notNull(),
    createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
  },
  (table) => [
    index('idx_contact_events_contact_id').on(table.contactId),
    index('idx_contact_events_type').on(table.eventType),
    index('idx_contact_events_date').on(table.eventDate),
  ]
);

// Type exports
export type ContactRow = typeof contacts.$inferSelect;
export type NewContactRow = typeof contacts.$inferInsert;
export type ContactEventRow = typeof contactEvents.$inferSelect;
export type NewContactEventRow = typeof contactEvents.$inferInsert;
