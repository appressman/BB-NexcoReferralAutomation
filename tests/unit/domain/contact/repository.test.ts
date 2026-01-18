import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import Database from 'better-sqlite3';
import { createTestDatabase, type DrizzleDB } from '../../../../src/db/connection.js';
import { runMigrations } from '../../../../src/db/migrate.js';
import {
  ContactRepository,
  ContactNotFoundError,
} from '../../../../src/domain/contact/repository.js';
import type { CreateContactInput, CreateContactEventInput } from '../../../../src/domain/contact/types.js';

describe('ContactRepository', () => {
  let db: DrizzleDB;
  let repository: ContactRepository;

  beforeEach(() => {
    db = createTestDatabase();
    runMigrations(db);
    repository = new ContactRepository(db);
  });

  afterEach(() => {
    const sqliteDb = (db as unknown as { $client: Database.Database }).$client;
    if (sqliteDb && typeof sqliteDb.close === 'function') {
      sqliteDb.close();
    }
  });

  const createValidInput = (overrides: Partial<CreateContactInput> = {}): CreateContactInput => ({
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
    ...overrides,
  });

  describe('create', () => {
    it('should create a contact with all fields', async () => {
      const input = createValidInput();

      const contact = await repository.create(input);

      expect(contact.id).toBeDefined();
      expect(contact.name).toBe('John Doe');
      expect(contact.firstName).toBe('John');
      expect(contact.lastName).toBe('Doe');
      expect(contact.email).toBe('john@example.com');
      expect(contact.company).toBe('Acme Corp');
      expect(contact.linkedInId).toBe('johndoe123');
      expect(contact.metadata).toEqual({ profileViews: 100 });
      expect(contact.createdAt).toBeInstanceOf(Date);
      expect(contact.updatedAt).toBeInstanceOf(Date);
    });

    it('should create a contact with only required fields', async () => {
      const input: CreateContactInput = {
        name: 'Jane Smith',
        source: 'manual',
      };

      const contact = await repository.create(input);

      expect(contact.id).toBeDefined();
      expect(contact.name).toBe('Jane Smith');
      expect(contact.source).toBe('manual');
      expect(contact.email).toBeNull();
      expect(contact.company).toBeNull();
    });
  });

  describe('findById', () => {
    it('should find a contact by ID', async () => {
      const created = await repository.create(createValidInput());

      const found = await repository.findById(created.id);

      expect(found).not.toBeNull();
      expect(found!.id).toBe(created.id);
      expect(found!.name).toBe('John Doe');
    });

    it('should return null for non-existent ID', async () => {
      const found = await repository.findById('non-existent');

      expect(found).toBeNull();
    });
  });

  describe('findByLinkedInId', () => {
    it('should find a contact by LinkedIn ID', async () => {
      await repository.create(createValidInput({ linkedInId: 'unique-li-id' }));

      const found = await repository.findByLinkedInId('unique-li-id');

      expect(found).not.toBeNull();
      expect(found!.linkedInId).toBe('unique-li-id');
    });

    it('should return null for non-existent LinkedIn ID', async () => {
      const found = await repository.findByLinkedInId('non-existent');

      expect(found).toBeNull();
    });
  });

  describe('findByEmail', () => {
    it('should find a contact by email (case-insensitive)', async () => {
      await repository.create(createValidInput({ email: 'test@example.com' }));

      const found = await repository.findByEmail('TEST@EXAMPLE.COM');

      expect(found).not.toBeNull();
      expect(found!.email).toBe('test@example.com');
    });

    it('should return null for non-existent email', async () => {
      const found = await repository.findByEmail('nonexistent@example.com');

      expect(found).toBeNull();
    });
  });

  describe('findByName', () => {
    it('should find contacts by partial name match', async () => {
      await repository.create(createValidInput({ name: 'John Doe' }));
      await repository.create(createValidInput({ name: 'John Smith', linkedInId: 'smith123' }));
      await repository.create(createValidInput({ name: 'Jane Doe', linkedInId: 'jane123' }));

      const results = await repository.findByName('John');

      expect(results).toHaveLength(2);
      expect(results.map((c) => c.name)).toContain('John Doe');
      expect(results.map((c) => c.name)).toContain('John Smith');
    });

    it('should return empty array for no matches', async () => {
      await repository.create(createValidInput());

      const results = await repository.findByName('NonExistent');

      expect(results).toHaveLength(0);
    });
  });

  describe('search', () => {
    beforeEach(async () => {
      await repository.create(createValidInput({ name: 'John Doe', company: 'Acme Corp', source: 'linkedin' }));
      await repository.create(createValidInput({ name: 'Jane Smith', company: 'Tech Inc', source: 'crm', linkedInId: 'jane123' }));
      await repository.create(createValidInput({ name: 'Bob Johnson', company: 'Acme Corp', source: 'manual', linkedInId: 'bob123' }));
    });

    it('should search by name', async () => {
      const results = await repository.search({ name: 'John' });

      expect(results).toHaveLength(2); // John Doe and Bob Johnson
    });

    it('should search by company', async () => {
      const results = await repository.search({ company: 'Acme' });

      expect(results).toHaveLength(2);
    });

    it('should search by source', async () => {
      const results = await repository.search({ source: 'linkedin' });

      expect(results).toHaveLength(1);
      expect(results[0].source).toBe('linkedin');
    });

    it('should combine search filters', async () => {
      const results = await repository.search({ name: 'John', source: 'manual' });

      expect(results).toHaveLength(1);
      expect(results[0].name).toBe('Bob Johnson');
    });

    it('should support pagination', async () => {
      const page1 = await repository.search({ limit: 2, offset: 0 });
      const page2 = await repository.search({ limit: 2, offset: 2 });

      expect(page1).toHaveLength(2);
      expect(page2).toHaveLength(1);
    });
  });

  describe('findAll', () => {
    it('should return all contacts with pagination', async () => {
      for (let i = 0; i < 5; i++) {
        await repository.create(createValidInput({ name: `Contact ${i}`, linkedInId: `li-${i}` }));
      }

      const page1 = await repository.findAll({ limit: 3 });
      const page2 = await repository.findAll({ limit: 3, offset: 3 });

      expect(page1).toHaveLength(3);
      expect(page2).toHaveLength(2);
    });

    it('should filter by source', async () => {
      await repository.create(createValidInput({ source: 'linkedin' }));
      await repository.create(createValidInput({ source: 'crm', linkedInId: 'crm123' }));

      const linkedInContacts = await repository.findAll({ source: 'linkedin' });

      expect(linkedInContacts).toHaveLength(1);
      expect(linkedInContacts[0].source).toBe('linkedin');
    });
  });

  describe('update', () => {
    it('should update contact fields', async () => {
      const contact = await repository.create(createValidInput());

      const updated = await repository.update(contact.id, {
        name: 'Jane Doe',
        company: 'New Company',
      });

      expect(updated.name).toBe('Jane Doe');
      expect(updated.company).toBe('New Company');
      expect(updated.email).toBe('john@example.com'); // Unchanged
    });

    it('should throw ContactNotFoundError for non-existent ID', async () => {
      await expect(repository.update('non-existent', { name: 'Test' })).rejects.toThrow(
        ContactNotFoundError
      );
    });
  });

  describe('delete', () => {
    it('should delete a contact', async () => {
      const contact = await repository.create(createValidInput());

      await repository.delete(contact.id);

      const found = await repository.findById(contact.id);
      expect(found).toBeNull();
    });

    it('should throw ContactNotFoundError for non-existent ID', async () => {
      await expect(repository.delete('non-existent')).rejects.toThrow(ContactNotFoundError);
    });
  });

  describe('findDuplicates', () => {
    it('should find duplicates by LinkedIn ID', async () => {
      await repository.create(createValidInput({ linkedInId: 'exact-match' }));

      const duplicates = await repository.findDuplicates({
        name: 'Different Name',
        linkedInId: 'exact-match',
        source: 'linkedin',
      });

      expect(duplicates).toHaveLength(1);
      expect(duplicates[0].result.confidence).toBe(1.0);
    });

    it('should find duplicates by email', async () => {
      await repository.create(createValidInput({ email: 'duplicate@example.com', linkedInId: null }));

      const duplicates = await repository.findDuplicates({
        name: 'Different Name',
        email: 'DUPLICATE@EXAMPLE.COM',
        source: 'manual',
      });

      expect(duplicates).toHaveLength(1);
      expect(duplicates[0].result.confidence).toBe(0.95);
    });

    it('should find duplicates by name similarity', async () => {
      await repository.create(createValidInput({ linkedInId: null, email: null }));

      const duplicates = await repository.findDuplicates({
        name: 'John Doe',
        source: 'manual',
      });

      expect(duplicates).toHaveLength(1);
    });

    it('should sort duplicates by confidence', async () => {
      await repository.create(createValidInput({ name: 'John Doe', linkedInId: null, email: null }));
      await repository.create(createValidInput({ name: 'Similar Name', linkedInId: 'exact-id', email: null }));

      const duplicates = await repository.findDuplicates({
        name: 'John Doe',
        linkedInId: 'exact-id',
        source: 'linkedin',
      });

      expect(duplicates.length).toBeGreaterThan(0);
      expect(duplicates[0].result.confidence).toBe(1.0);
    });
  });

  describe('upsertByLinkedIn', () => {
    it('should create new contact when no LinkedIn match exists', async () => {
      const result = await repository.upsertByLinkedIn({
        name: 'New Contact',
        linkedInId: 'new-li-id',
        source: 'linkedin',
      });

      expect(result.created).toBe(true);
      expect(result.contact.linkedInId).toBe('new-li-id');
    });

    it('should update existing contact when LinkedIn match exists', async () => {
      await repository.create(createValidInput({ linkedInId: 'existing-li-id', name: 'Old Name' }));

      const result = await repository.upsertByLinkedIn({
        name: 'Updated Name',
        linkedInId: 'existing-li-id',
        source: 'linkedin',
      });

      expect(result.created).toBe(false);
      expect(result.contact.name).toBe('Updated Name');
    });
  });

  describe('events', () => {
    let contactId: string;

    beforeEach(async () => {
      const contact = await repository.create(createValidInput());
      contactId = contact.id;
    });

    const createEventInput = (overrides: Partial<CreateContactEventInput> = {}): CreateContactEventInput => ({
      contactId,
      eventType: 'job_change',
      eventDate: new Date('2024-01-15'),
      title: 'New Job',
      description: 'Started at new company',
      rawData: { previousJob: 'Developer' },
      source: 'linkedin',
      ...overrides,
    });

    describe('addEvent', () => {
      it('should add an event to a contact', async () => {
        const event = await repository.addEvent(contactId, createEventInput());

        expect(event.id).toBeDefined();
        expect(event.contactId).toBe(contactId);
        expect(event.eventType).toBe('job_change');
        expect(event.title).toBe('New Job');
        expect(event.rawData).toEqual({ previousJob: 'Developer' });
      });

      it('should add an event with only required fields', async () => {
        const event = await repository.addEvent(contactId, {
          contactId,
          eventType: 'promotion',
          eventDate: new Date(),
        });

        expect(event.eventType).toBe('promotion');
        expect(event.title).toBeNull();
        expect(event.description).toBeNull();
      });
    });

    describe('getEvents', () => {
      beforeEach(async () => {
        await repository.addEvent(contactId, createEventInput({ eventType: 'job_change' }));
        await repository.addEvent(contactId, createEventInput({ eventType: 'promotion' }));
        await repository.addEvent(contactId, createEventInput({ eventType: 'job_change' }));
      });

      it('should get all events for a contact', async () => {
        const events = await repository.getEvents(contactId);

        expect(events).toHaveLength(3);
      });

      it('should filter events by type', async () => {
        const events = await repository.getEvents(contactId, { type: 'job_change' });

        expect(events).toHaveLength(2);
        expect(events.every((e) => e.eventType === 'job_change')).toBe(true);
      });

      it('should limit results', async () => {
        const events = await repository.getEvents(contactId, { limit: 2 });

        expect(events).toHaveLength(2);
      });
    });

    describe('getRecentEvents', () => {
      it('should get recent events across all contacts', async () => {
        const contact2 = await repository.create(createValidInput({ name: 'Jane', linkedInId: 'jane456' }));

        await repository.addEvent(contactId, createEventInput());
        await repository.addEvent(contact2.id, createEventInput({ contactId: contact2.id }));

        const events = await repository.getRecentEvents();

        expect(events).toHaveLength(2);
        expect(events[0].contact).toBeDefined();
        expect(events[0].contact.name).toBeDefined();
      });

      it('should filter recent events by type', async () => {
        await repository.addEvent(contactId, createEventInput({ eventType: 'job_change' }));
        await repository.addEvent(contactId, createEventInput({ eventType: 'promotion' }));

        const events = await repository.getRecentEvents({ type: 'promotion' });

        expect(events).toHaveLength(1);
        expect(events[0].eventType).toBe('promotion');
      });
    });
  });
});
