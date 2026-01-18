/**
 * Contact repository for database operations
 */

import { eq, like, and, desc, sql } from 'drizzle-orm';
import type { DrizzleDB } from '../../db/connection.js';
import { contacts, contactEvents } from '../../db/schema/contacts.js';
import { generateId } from '../../utils/uuid.js';
import { now } from '../../utils/timestamp.js';
import type {
  Contact,
  ContactEvent,
  CreateContactInput,
  UpdateContactInput,
  CreateContactEventInput,
  ContactSource,
  EventType,
} from './types.js';
import { isDuplicateCandidate, type DuplicateCheckResult } from './deduplication.js';

export class ContactNotFoundError extends Error {
  constructor(id: string) {
    super(`Contact not found: ${id}`);
    this.name = 'ContactNotFoundError';
  }
}

export interface SearchOptions {
  name?: string;
  company?: string;
  source?: ContactSource;
  limit?: number;
  offset?: number;
}

export interface FindAllOptions {
  limit?: number;
  offset?: number;
  source?: ContactSource;
}

export interface EventQueryOptions {
  type?: EventType;
  limit?: number;
  since?: Date;
}

/**
 * Repository for contact CRUD operations
 */
export class ContactRepository {
  constructor(private db: DrizzleDB) {}

  /**
   * Create a new contact
   */
  async create(input: CreateContactInput): Promise<Contact> {
    const id = generateId();
    const timestamp = now();

    const row = {
      id,
      name: input.name,
      firstName: input.firstName ?? null,
      lastName: input.lastName ?? null,
      email: input.email ?? null,
      phone: input.phone ?? null,
      company: input.company ?? null,
      jobTitle: input.jobTitle ?? null,
      linkedInId: input.linkedInId ?? null,
      linkedInUrl: input.linkedInUrl ?? null,
      estimatedBirthYear: input.estimatedBirthYear ?? null,
      location: input.location ?? null,
      source: input.source,
      sourceId: input.sourceId ?? null,
      metadata: input.metadata ? JSON.stringify(input.metadata) : null,
      lastInteractionAt: input.lastInteractionAt ?? null,
      createdAt: timestamp,
      updatedAt: timestamp,
    };

    this.db.insert(contacts).values(row).run();

    return this.rowToContact(row);
  }

  /**
   * Find a contact by ID
   */
  async findById(id: string): Promise<Contact | null> {
    const row = this.db.select().from(contacts).where(eq(contacts.id, id)).get();
    return row ? this.rowToContact(row) : null;
  }

  /**
   * Find a contact by LinkedIn ID
   */
  async findByLinkedInId(linkedInId: string): Promise<Contact | null> {
    const row = this.db
      .select()
      .from(contacts)
      .where(eq(contacts.linkedInId, linkedInId))
      .get();
    return row ? this.rowToContact(row) : null;
  }

  /**
   * Find a contact by email
   */
  async findByEmail(email: string): Promise<Contact | null> {
    const row = this.db
      .select()
      .from(contacts)
      .where(eq(contacts.email, email.toLowerCase()))
      .get();
    return row ? this.rowToContact(row) : null;
  }

  /**
   * Find a contact by source and sourceId
   */
  async findBySourceId(source: string, sourceId: string): Promise<Contact | null> {
    const row = this.db
      .select()
      .from(contacts)
      .where(and(eq(contacts.source, source), eq(contacts.sourceId, sourceId)))
      .get();
    return row ? this.rowToContact(row) : null;
  }

  /**
   * Find contacts by name (case-insensitive partial match)
   */
  async findByName(name: string): Promise<Contact[]> {
    const rows = this.db
      .select()
      .from(contacts)
      .where(like(contacts.name, `%${name}%`))
      .all();
    return rows.map((row) => this.rowToContact(row));
  }

  /**
   * Search contacts with filters
   */
  async search(options: SearchOptions = {}): Promise<Contact[]> {
    const conditions = [];

    if (options.name) {
      conditions.push(like(contacts.name, `%${options.name}%`));
    }
    if (options.company) {
      conditions.push(like(contacts.company, `%${options.company}%`));
    }
    if (options.source) {
      conditions.push(eq(contacts.source, options.source));
    }

    let query = this.db.select().from(contacts);

    if (conditions.length > 0) {
      query = query.where(and(...conditions)) as typeof query;
    }

    const rows = query
      .limit(options.limit ?? 50)
      .offset(options.offset ?? 0)
      .all();

    return rows.map((row) => this.rowToContact(row));
  }

  /**
   * Get all contacts with pagination
   */
  async findAll(options: FindAllOptions = {}): Promise<Contact[]> {
    let query = this.db.select().from(contacts);

    if (options.source) {
      query = query.where(eq(contacts.source, options.source)) as typeof query;
    }

    const rows = query
      .orderBy(contacts.name)
      .limit(options.limit ?? 100)
      .offset(options.offset ?? 0)
      .all();

    return rows.map((row) => this.rowToContact(row));
  }

  /**
   * Update a contact
   */
  async update(id: string, input: UpdateContactInput): Promise<Contact> {
    const existing = await this.findById(id);
    if (!existing) {
      throw new ContactNotFoundError(id);
    }

    const updateData: Record<string, unknown> = {
      updatedAt: now(),
    };

    if (input.name !== undefined) updateData['name'] = input.name;
    if (input.firstName !== undefined) updateData['firstName'] = input.firstName;
    if (input.lastName !== undefined) updateData['lastName'] = input.lastName;
    if (input.email !== undefined) updateData['email'] = input.email;
    if (input.phone !== undefined) updateData['phone'] = input.phone;
    if (input.company !== undefined) updateData['company'] = input.company;
    if (input.jobTitle !== undefined) updateData['jobTitle'] = input.jobTitle;
    if (input.linkedInId !== undefined) updateData['linkedInId'] = input.linkedInId;
    if (input.linkedInUrl !== undefined) updateData['linkedInUrl'] = input.linkedInUrl;
    if (input.estimatedBirthYear !== undefined) updateData['estimatedBirthYear'] = input.estimatedBirthYear;
    if (input.location !== undefined) updateData['location'] = input.location;
    if (input.source !== undefined) updateData['source'] = input.source;
    if (input.sourceId !== undefined) updateData['sourceId'] = input.sourceId;
    if (input.metadata !== undefined) updateData['metadata'] = JSON.stringify(input.metadata);
    if (input.lastInteractionAt !== undefined) updateData['lastInteractionAt'] = input.lastInteractionAt;

    this.db.update(contacts).set(updateData).where(eq(contacts.id, id)).run();

    return (await this.findById(id))!;
  }

  /**
   * Delete a contact
   */
  async delete(id: string): Promise<void> {
    const existing = await this.findById(id);
    if (!existing) {
      throw new ContactNotFoundError(id);
    }
    this.db.delete(contacts).where(eq(contacts.id, id)).run();
  }

  /**
   * Find potential duplicates for a contact input
   */
  async findDuplicates(
    input: CreateContactInput
  ): Promise<Array<{ contact: Contact; result: DuplicateCheckResult }>> {
    const duplicates: Array<{ contact: Contact; result: DuplicateCheckResult }> = [];

    // Check by LinkedIn ID first (most reliable)
    if (input.linkedInId) {
      const byLinkedIn = await this.findByLinkedInId(input.linkedInId);
      if (byLinkedIn) {
        const result = isDuplicateCandidate(byLinkedIn, input);
        if (result.isDuplicate) {
          duplicates.push({ contact: byLinkedIn, result });
        }
      }
    }

    // Check by email
    if (input.email) {
      const byEmail = await this.findByEmail(input.email);
      if (byEmail && !duplicates.some((d) => d.contact.id === byEmail.id)) {
        const result = isDuplicateCandidate(byEmail, input);
        if (result.isDuplicate) {
          duplicates.push({ contact: byEmail, result });
        }
      }
    }

    // Check by name
    const byName = await this.findByName(input.name);
    for (const contact of byName) {
      if (!duplicates.some((d) => d.contact.id === contact.id)) {
        const result = isDuplicateCandidate(contact, input);
        if (result.isDuplicate) {
          duplicates.push({ contact, result });
        }
      }
    }

    // Sort by confidence
    return duplicates.sort((a, b) => b.result.confidence - a.result.confidence);
  }

  /**
   * Upsert a contact by LinkedIn ID
   */
  async upsertByLinkedIn(
    input: CreateContactInput & { linkedInId: string }
  ): Promise<{ contact: Contact; created: boolean }> {
    const existing = await this.findByLinkedInId(input.linkedInId);

    if (existing) {
      const updated = await this.update(existing.id, input);
      return { contact: updated, created: false };
    } else {
      const created = await this.create(input);
      return { contact: created, created: true };
    }
  }

  /**
   * Add an event to a contact
   */
  async addEvent(contactId: string, input: CreateContactEventInput): Promise<ContactEvent> {
    const id = generateId();
    const timestamp = now();

    const row = {
      id,
      contactId,
      eventType: input.eventType,
      eventDate: input.eventDate,
      title: input.title ?? null,
      description: input.description ?? null,
      rawData: input.rawData ? JSON.stringify(input.rawData) : null,
      source: input.source ?? null,
      detectedAt: input.detectedAt ?? timestamp,
      createdAt: timestamp,
    };

    this.db.insert(contactEvents).values(row).run();

    return this.rowToEvent(row);
  }

  /**
   * Get events for a contact
   */
  async getEvents(contactId: string, options: EventQueryOptions = {}): Promise<ContactEvent[]> {
    let query = this.db
      .select()
      .from(contactEvents)
      .where(eq(contactEvents.contactId, contactId));

    if (options.type) {
      query = query.where(
        and(eq(contactEvents.contactId, contactId), eq(contactEvents.eventType, options.type))
      ) as typeof query;
    }

    const rows = query
      .orderBy(desc(contactEvents.eventDate))
      .limit(options.limit ?? 100)
      .all();

    return rows.map((row) => this.rowToEvent(row));
  }

  /**
   * Get recent events across all contacts
   */
  async getRecentEvents(
    options: EventQueryOptions = {}
  ): Promise<Array<ContactEvent & { contact: Contact }>> {
    const conditions = [];

    if (options.type) {
      conditions.push(eq(contactEvents.eventType, options.type));
    }

    if (options.since) {
      conditions.push(sql`${contactEvents.detectedAt} >= ${options.since}`);
    }

    let query = this.db
      .select({
        event: contactEvents,
        contact: contacts,
      })
      .from(contactEvents)
      .innerJoin(contacts, eq(contactEvents.contactId, contacts.id));

    if (conditions.length > 0) {
      query = query.where(and(...conditions)) as typeof query;
    }

    const rows = query
      .orderBy(desc(contactEvents.detectedAt))
      .limit(options.limit ?? 50)
      .all();

    return rows.map((row) => ({
      ...this.rowToEvent(row.event),
      contact: this.rowToContact(row.contact),
    }));
  }

  // Helper methods

  private rowToContact(row: typeof contacts.$inferSelect): Contact {
    return {
      id: row.id,
      name: row.name,
      firstName: row.firstName,
      lastName: row.lastName,
      email: row.email,
      phone: row.phone,
      company: row.company,
      jobTitle: row.jobTitle,
      linkedInId: row.linkedInId,
      linkedInUrl: row.linkedInUrl,
      estimatedBirthYear: row.estimatedBirthYear,
      location: row.location,
      source: row.source as ContactSource,
      sourceId: row.sourceId,
      metadata: row.metadata ? JSON.parse(row.metadata) : {},
      lastInteractionAt: row.lastInteractionAt,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }

  private rowToEvent(row: typeof contactEvents.$inferSelect): ContactEvent {
    return {
      id: row.id,
      contactId: row.contactId,
      eventType: row.eventType as EventType,
      eventDate: row.eventDate,
      title: row.title,
      description: row.description,
      rawData: row.rawData ? JSON.parse(row.rawData) : null,
      source: row.source,
      detectedAt: row.detectedAt,
      createdAt: row.createdAt,
    };
  }
}
