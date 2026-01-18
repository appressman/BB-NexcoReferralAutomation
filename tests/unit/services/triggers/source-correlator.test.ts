import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { SourceCorrelator } from '../../../../src/services/triggers/source-correlator.js';
import { ContactRepository } from '../../../../src/domain/contact/repository.js';
import { createTestDatabase, type DrizzleDB } from '../../../../src/db/connection.js';
import { runMigrations } from '../../../../src/db/migrate.js';
import type { CreateContactInput } from '../../../../src/domain/contact/types.js';
import type { ProfileSnapshot } from '../../../../src/services/triggers/types.js';
import Database from 'better-sqlite3';

describe('SourceCorrelator', () => {
  let db: DrizzleDB;
  let correlator: SourceCorrelator;
  let contactRepo: ContactRepository;

  beforeEach(() => {
    db = createTestDatabase();
    runMigrations(db);
    correlator = new SourceCorrelator(db);
    contactRepo = new ContactRepository(db);
  });

  afterEach(() => {
    const sqliteDb = (db as unknown as { $client: Database.Database }).$client;
    if (sqliteDb && typeof sqliteDb.close === 'function') {
      sqliteDb.close();
    }
  });

  const createLinkedInContact = (overrides: Partial<CreateContactInput> = {}): CreateContactInput => ({
    name: 'John Doe',
    firstName: 'John',
    lastName: 'Doe',
    email: null,
    phone: null,
    company: 'TechCorp',
    jobTitle: 'Software Engineer',
    linkedInId: 'johndoe',
    linkedInUrl: 'https://linkedin.com/in/johndoe',
    estimatedBirthYear: null,
    location: 'Boston, MA',
    source: 'linkedin',
    sourceId: 'linkedin-johndoe',
    metadata: { headline: 'Building great software' },
    lastInteractionAt: new Date('2024-01-15'),
    ...overrides,
  });

  const createNexcoContact = (overrides: Partial<CreateContactInput> = {}): CreateContactInput => ({
    name: 'John Doe',
    firstName: 'John',
    lastName: 'Doe',
    email: 'john.doe@example.com',
    phone: '+15551234567',
    company: 'TechCorp',
    jobTitle: 'Senior Engineer',
    linkedInId: null,
    linkedInUrl: null,
    estimatedBirthYear: 1985,
    location: 'Boston',
    source: 'nexco',
    sourceId: 'nexco-johndoe',
    metadata: { chapter: 'NOVA Core', memberSince: '2020' },
    lastInteractionAt: new Date('2024-01-20'),
    ...overrides,
  });

  describe('correlateContact', () => {
    it('should correlate contacts from different sources by email', async () => {
      const linkedInContact = await contactRepo.create(
        createLinkedInContact({ email: 'john.doe@example.com' })
      );
      const nexcoContact = await contactRepo.create(
        createNexcoContact({ linkedInId: null }) // neXco has same email but no linkedInId
      );

      const correlated = await correlator.correlateContact(linkedInContact.id);

      expect(correlated.linkedContacts).toHaveLength(1);
      expect(correlated.linkedContacts[0].id).toBe(nexcoContact.id);
      expect(correlated.sources).toContain('linkedin');
      expect(correlated.sources).toContain('nexco');
    });

    it('should correlate contacts by name and company', async () => {
      const linkedInContact = await contactRepo.create(
        createLinkedInContact({ linkedInId: 'li-john', email: null })
      );
      const nexcoContact = await contactRepo.create(
        createNexcoContact({ linkedInId: null, email: 'other@email.com' })
      );

      const correlated = await correlator.correlateContact(linkedInContact.id);

      // Should match by name + company
      expect(correlated.linkedContacts).toHaveLength(1);
      expect(correlated.linkedContacts[0].id).toBe(nexcoContact.id);
    });

    it('should return empty when no correlations found', async () => {
      const contact = await contactRepo.create(
        createLinkedInContact({ name: 'Unique Person', company: 'Unique Corp' })
      );

      const correlated = await correlator.correlateContact(contact.id);

      expect(correlated.linkedContacts).toHaveLength(0);
      expect(correlated.sources).toHaveLength(1);
    });

    it('should merge metadata from multiple sources', async () => {
      const linkedInContact = await contactRepo.create(
        createLinkedInContact({ email: 'john.doe@example.com' })
      );
      await contactRepo.create(
        createNexcoContact({ linkedInId: null }) // Correlates by email
      );

      const correlated = await correlator.correlateContact(linkedInContact.id);

      expect(correlated.mergedMetadata).toHaveProperty('headline');
      expect(correlated.mergedMetadata).toHaveProperty('chapter');
    });
  });

  describe('buildEnrichedProfile', () => {
    it('should build enriched profile from multiple sources', async () => {
      const linkedInContact = await contactRepo.create(
        createLinkedInContact({ email: 'john.doe@example.com' })
      );
      await contactRepo.create(createNexcoContact({ linkedInId: null })); // Correlates by email

      const enriched = await correlator.buildEnrichedProfile(linkedInContact.id);

      // Should have best data from each source
      expect(enriched.email).toBe('john.doe@example.com'); // Available from both
      expect(enriched.phone).toBe('+15551234567'); // From neXco
      expect(enriched.linkedInUrl).toBe('https://linkedin.com/in/johndoe'); // From LinkedIn
    });

    it('should prefer more recent interaction data', async () => {
      const linkedInContact = await contactRepo.create(
        createLinkedInContact({
          email: 'john.doe@example.com',
          lastInteractionAt: new Date('2024-01-01'),
        })
      );
      await contactRepo.create(
        createNexcoContact({
          linkedInId: null, // Correlates by email
          lastInteractionAt: new Date('2024-02-01'),
        })
      );

      const enriched = await correlator.buildEnrichedProfile(linkedInContact.id);

      expect(enriched.lastInteractionAt?.getTime()).toBe(new Date('2024-02-01').getTime());
    });

    it('should calculate data completeness score', async () => {
      const contact = await contactRepo.create(createLinkedInContact());

      const enriched = await correlator.buildEnrichedProfile(contact.id);

      expect(enriched.completenessScore).toBeGreaterThan(0);
      expect(enriched.completenessScore).toBeLessThanOrEqual(1);
    });
  });

  describe('detectCrossSourceChanges', () => {
    it('should detect job change across sources', async () => {
      const oldSnapshot: ProfileSnapshot = {
        contactId: 'c1',
        linkedInId: 'johndoe',
        name: 'John Doe',
        company: 'OldCorp',
        jobTitle: 'Engineer',
        industry: 'Technology',
        location: 'Boston',
        snapshotAt: new Date('2024-01-01'),
      };

      const newLinkedInData: ProfileSnapshot = {
        contactId: 'c1',
        linkedInId: 'johndoe',
        name: 'John Doe',
        company: 'NewCorp',
        jobTitle: 'Senior Engineer',
        industry: 'Technology',
        location: 'Boston',
        snapshotAt: new Date('2024-02-01'),
      };

      const newNexcoData: ProfileSnapshot = {
        contactId: 'c1',
        linkedInId: 'johndoe',
        name: 'John Doe',
        company: 'NewCorp', // Confirms the change
        jobTitle: 'Senior Engineer',
        industry: 'Technology',
        location: 'Boston',
        snapshotAt: new Date('2024-02-01'),
      };

      const changes = correlator.detectCrossSourceChanges(
        oldSnapshot,
        [newLinkedInData, newNexcoData]
      );

      expect(changes.hasChange).toBe(true);
      expect(changes.confirmedBySources).toBeGreaterThan(1);
      expect(changes.confidence).toBeGreaterThan(0.8);
    });

    it('should lower confidence when sources disagree', async () => {
      const oldSnapshot: ProfileSnapshot = {
        contactId: 'c1',
        linkedInId: 'johndoe',
        name: 'John Doe',
        company: 'OldCorp',
        jobTitle: 'Engineer',
        industry: 'Technology',
        location: 'Boston',
        snapshotAt: new Date('2024-01-01'),
      };

      const newLinkedInData: ProfileSnapshot = {
        contactId: 'c1',
        linkedInId: 'johndoe',
        name: 'John Doe',
        company: 'NewCorp', // Changed
        jobTitle: 'Engineer',
        industry: 'Technology',
        location: 'Boston',
        snapshotAt: new Date('2024-02-01'),
      };

      const newNexcoData: ProfileSnapshot = {
        contactId: 'c1',
        linkedInId: 'johndoe',
        name: 'John Doe',
        company: 'OldCorp', // Still old company
        jobTitle: 'Engineer',
        industry: 'Technology',
        location: 'Boston',
        snapshotAt: new Date('2024-02-01'),
      };

      const changes = correlator.detectCrossSourceChanges(
        oldSnapshot,
        [newLinkedInData, newNexcoData]
      );

      expect(changes.hasChange).toBe(true);
      expect(changes.confidence).toBeLessThan(0.8);
    });
  });

  describe('findRelatedContacts', () => {
    it('should find contacts at same company', async () => {
      const contact1 = await contactRepo.create(
        createLinkedInContact({ sourceId: 'li-1', linkedInId: 'user1' })
      );
      await contactRepo.create(
        createLinkedInContact({ sourceId: 'li-2', linkedInId: 'user2', name: 'Jane Smith' })
      );
      await contactRepo.create(
        createLinkedInContact({
          sourceId: 'li-3',
          linkedInId: 'user3',
          name: 'Bob Wilson',
          company: 'OtherCorp',
        })
      );

      const related = await correlator.findRelatedContacts(contact1.id, { sameCompany: true });

      expect(related).toHaveLength(1); // Jane Smith at same company
      expect(related[0].name).toBe('Jane Smith');
    });

    it('should find contacts at same location', async () => {
      const contact1 = await contactRepo.create(
        createLinkedInContact({ sourceId: 'li-1', linkedInId: 'user1' })
      );
      await contactRepo.create(
        createLinkedInContact({
          sourceId: 'li-2',
          linkedInId: 'user2',
          name: 'Jane Smith',
          company: 'OtherCorp',
          location: 'Boston, MA',
        })
      );
      await contactRepo.create(
        createLinkedInContact({
          sourceId: 'li-3',
          linkedInId: 'user3',
          name: 'Bob Wilson',
          company: 'OtherCorp',
          location: 'San Francisco',
        })
      );

      const related = await correlator.findRelatedContacts(contact1.id, { sameLocation: true });

      expect(related).toHaveLength(1); // Jane Smith at same location
    });
  });
});
