import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { TrackingRepository } from '../../../../src/domain/tracking/repository.js';
import { MemberRepository } from '../../../../src/domain/member/repository.js';
import { ContactRepository } from '../../../../src/domain/contact/repository.js';
import { createTestDatabase, type DrizzleDB } from '../../../../src/db/connection.js';
import { runMigrations } from '../../../../src/db/migrate.js';
import Database from 'better-sqlite3';

describe('TrackingRepository', () => {
  let db: DrizzleDB;
  let trackingRepo: TrackingRepository;
  let memberRepo: MemberRepository;
  let contactRepo: ContactRepository;
  let fromMemberId: string;
  let toMemberId: string;
  let contactId: string;

  beforeEach(async () => {
    db = createTestDatabase();
    runMigrations(db);
    trackingRepo = new TrackingRepository(db);
    memberRepo = new MemberRepository(db);
    contactRepo = new ContactRepository(db);

    // Create test members
    const fromMember = await memberRepo.create({
      name: 'John Smith',
      businessName: 'Smith Co',
      profession: 'Consultant',
    });
    fromMemberId = fromMember.id;

    const toMember = await memberRepo.create({
      name: 'Sarah Johnson',
      businessName: 'Johnson Insurance',
      profession: 'Insurance Broker',
    });
    toMemberId = toMember.id;

    // Create test contact
    const contact = await contactRepo.create({
      name: 'Bob Wilson',
      firstName: 'Bob',
      lastName: 'Wilson',
      email: 'bob@example.com',
      phone: null,
      company: 'Wilson Corp',
      jobTitle: 'CEO',
      linkedInId: null,
      linkedInUrl: null,
      estimatedBirthYear: null,
      location: 'Boston',
      source: 'manual',
      sourceId: null,
      metadata: {},
      lastInteractionAt: null,
    });
    contactId = contact.id;
  });

  afterEach(() => {
    const sqliteDb = (db as unknown as { $client: Database.Database }).$client;
    if (sqliteDb && typeof sqliteDb.close === 'function') {
      sqliteDb.close();
    }
  });

  describe('create', () => {
    it('should create a new referral', async () => {
      const referral = await trackingRepo.create(
        {
          toMemberId,
          contactId,
          notes: 'Test referral',
        },
        fromMemberId
      );

      expect(referral.id).toBeTruthy();
      expect(referral.fromMemberId).toBe(fromMemberId);
      expect(referral.toMemberId).toBe(toMemberId);
      expect(referral.contactId).toBe(contactId);
      expect(referral.outcome).toBe('pending');
      expect(referral.notes).toBe('Test referral');
    });

    it('should set referredAt to current time', async () => {
      const before = Date.now();
      const referral = await trackingRepo.create(
        { toMemberId, contactId },
        fromMemberId
      );
      const after = Date.now();

      expect(referral.referredAt).toBeGreaterThanOrEqual(before);
      expect(referral.referredAt).toBeLessThanOrEqual(after);
    });

    it('should allow optional opportunityId', async () => {
      const referral = await trackingRepo.create(
        {
          toMemberId,
          contactId,
          opportunityId: 'opp-123',
        },
        fromMemberId
      );

      expect(referral.opportunityId).toBe('opp-123');
    });

    it('should allow optional followUpDate', async () => {
      const followUpDate = Date.now() + 7 * 24 * 60 * 60 * 1000;
      const referral = await trackingRepo.create(
        {
          toMemberId,
          contactId,
          followUpDate,
        },
        fromMemberId
      );

      expect(referral.followUpDate).toBe(followUpDate);
    });
  });

  describe('findById', () => {
    it('should find existing referral', async () => {
      const created = await trackingRepo.create(
        { toMemberId, contactId },
        fromMemberId
      );

      const found = await trackingRepo.findById(created.id);

      expect(found).not.toBeNull();
      expect(found?.id).toBe(created.id);
    });

    it('should return null for non-existent referral', async () => {
      const found = await trackingRepo.findById('non-existent');
      expect(found).toBeNull();
    });
  });

  describe('updateOutcome', () => {
    it('should update referral outcome', async () => {
      const created = await trackingRepo.create(
        { toMemberId, contactId },
        fromMemberId
      );

      const updated = await trackingRepo.updateOutcome(created.id, {
        outcome: 'connected',
        outcomeNotes: 'Initial meeting scheduled',
      });

      expect(updated?.outcome).toBe('connected');
      expect(updated?.outcomeNotes).toBe('Initial meeting scheduled');
      expect(updated?.outcomeAt).not.toBeNull();
    });

    it('should update to converted', async () => {
      const created = await trackingRepo.create(
        { toMemberId, contactId },
        fromMemberId
      );

      const updated = await trackingRepo.updateOutcome(created.id, {
        outcome: 'converted',
        outcomeNotes: 'Closed deal',
      });

      expect(updated?.outcome).toBe('converted');
    });
  });

  describe('setFollowUpDate', () => {
    it('should set follow-up date', async () => {
      const created = await trackingRepo.create(
        { toMemberId, contactId },
        fromMemberId
      );
      const followUpDate = Date.now() + 7 * 24 * 60 * 60 * 1000;

      const updated = await trackingRepo.setFollowUpDate(created.id, followUpDate);

      expect(updated?.followUpDate).toBe(followUpDate);
    });

    it('should clear follow-up date when null', async () => {
      const created = await trackingRepo.create(
        { toMemberId, contactId, followUpDate: Date.now() },
        fromMemberId
      );

      const updated = await trackingRepo.setFollowUpDate(created.id, null);

      expect(updated?.followUpDate).toBeNull();
    });
  });

  describe('list', () => {
    it('should list all referrals', async () => {
      await trackingRepo.create({ toMemberId, contactId }, fromMemberId);
      await trackingRepo.create({ toMemberId, contactId }, fromMemberId);

      const referrals = await trackingRepo.list();

      expect(referrals).toHaveLength(2);
    });

    it('should filter by toMemberId', async () => {
      await trackingRepo.create({ toMemberId, contactId }, fromMemberId);

      const referrals = await trackingRepo.list({ toMemberId });

      expect(referrals).toHaveLength(1);
      expect(referrals[0].toMemberId).toBe(toMemberId);
    });

    it('should filter by fromMemberId', async () => {
      await trackingRepo.create({ toMemberId, contactId }, fromMemberId);

      const referrals = await trackingRepo.list({ fromMemberId });

      expect(referrals).toHaveLength(1);
      expect(referrals[0].fromMemberId).toBe(fromMemberId);
    });

    it('should filter by pendingOnly', async () => {
      const r1 = await trackingRepo.create({ toMemberId, contactId }, fromMemberId);
      await trackingRepo.create({ toMemberId, contactId }, fromMemberId);
      await trackingRepo.updateOutcome(r1.id, { outcome: 'converted' });

      const referrals = await trackingRepo.list({ pendingOnly: true });

      expect(referrals).toHaveLength(1);
      expect(referrals[0].outcome).toBe('pending');
    });

    it('should respect limit', async () => {
      await trackingRepo.create({ toMemberId, contactId }, fromMemberId);
      await trackingRepo.create({ toMemberId, contactId }, fromMemberId);
      await trackingRepo.create({ toMemberId, contactId }, fromMemberId);

      const referrals = await trackingRepo.list({ limit: 2 });

      expect(referrals).toHaveLength(2);
    });
  });

  describe('findByMember', () => {
    it('should find referrals received by member', async () => {
      await trackingRepo.create({ toMemberId, contactId }, fromMemberId);

      const referrals = await trackingRepo.findByMember(toMemberId);

      expect(referrals).toHaveLength(1);
    });
  });

  describe('findGivenByMember', () => {
    it('should find referrals given by member', async () => {
      await trackingRepo.create({ toMemberId, contactId }, fromMemberId);

      const referrals = await trackingRepo.findGivenByMember(fromMemberId);

      expect(referrals).toHaveLength(1);
    });
  });

  describe('findByContact', () => {
    it('should find referrals for a contact', async () => {
      await trackingRepo.create({ toMemberId, contactId }, fromMemberId);

      const referrals = await trackingRepo.findByContact(contactId);

      expect(referrals).toHaveLength(1);
    });
  });

  describe('getPendingFollowUps', () => {
    it('should get pending referrals', async () => {
      const r1 = await trackingRepo.create({ toMemberId, contactId }, fromMemberId);
      await trackingRepo.create({ toMemberId, contactId }, fromMemberId);
      await trackingRepo.updateOutcome(r1.id, { outcome: 'converted' });

      const pending = await trackingRepo.getPendingFollowUps();

      expect(pending).toHaveLength(1);
    });

    it('should filter by memberId', async () => {
      await trackingRepo.create({ toMemberId, contactId }, fromMemberId);

      const pending = await trackingRepo.getPendingFollowUps(toMemberId);

      expect(pending).toHaveLength(1);
    });
  });

  describe('getMemberStats', () => {
    it('should calculate member statistics', async () => {
      // Create referrals received
      const r1 = await trackingRepo.create({ toMemberId, contactId }, fromMemberId);
      await trackingRepo.create({ toMemberId, contactId }, fromMemberId);
      await trackingRepo.updateOutcome(r1.id, { outcome: 'converted' });

      const stats = await trackingRepo.getMemberStats(toMemberId);

      expect(stats.memberId).toBe(toMemberId);
      expect(stats.referralsReceived).toBe(2);
      expect(stats.conversions).toBe(1);
      expect(stats.conversionRate).toBe(0.5);
      expect(stats.pendingFollowUps).toBe(1);
    });

    it('should calculate referrals given', async () => {
      await trackingRepo.create({ toMemberId, contactId }, fromMemberId);

      const stats = await trackingRepo.getMemberStats(fromMemberId);

      expect(stats.referralsGiven).toBe(1);
    });
  });

  describe('delete', () => {
    it('should delete a referral', async () => {
      const created = await trackingRepo.create(
        { toMemberId, contactId },
        fromMemberId
      );

      const deleted = await trackingRepo.delete(created.id);

      expect(deleted).toBe(true);
      const found = await trackingRepo.findById(created.id);
      expect(found).toBeNull();
    });

    it('should return false for non-existent referral', async () => {
      const deleted = await trackingRepo.delete('non-existent');
      expect(deleted).toBe(false);
    });
  });
});
