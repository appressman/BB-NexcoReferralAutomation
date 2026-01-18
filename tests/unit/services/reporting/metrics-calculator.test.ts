import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { MetricsCalculator } from '../../../../src/services/reporting/metrics-calculator.js';
import { TrackingRepository } from '../../../../src/domain/tracking/repository.js';
import { MemberRepository } from '../../../../src/domain/member/repository.js';
import { ContactRepository } from '../../../../src/domain/contact/repository.js';
import { createTestDatabase, type DrizzleDB } from '../../../../src/db/connection.js';
import { runMigrations } from '../../../../src/db/migrate.js';
import Database from 'better-sqlite3';

describe('MetricsCalculator', () => {
  let db: DrizzleDB;
  let calculator: MetricsCalculator;
  let trackingRepo: TrackingRepository;
  let memberRepo: MemberRepository;
  let contactRepo: ContactRepository;
  let member1Id: string;
  let member2Id: string;
  let contactId: string;

  beforeEach(async () => {
    db = createTestDatabase();
    runMigrations(db);
    calculator = new MetricsCalculator({ db });
    trackingRepo = new TrackingRepository(db);
    memberRepo = new MemberRepository(db);
    contactRepo = new ContactRepository(db);

    // Create test members
    const member1 = await memberRepo.create({
      name: 'John Smith',
      businessName: 'Smith Co',
      profession: 'Consultant',
    });
    member1Id = member1.id;

    const member2 = await memberRepo.create({
      name: 'Sarah Johnson',
      businessName: 'Johnson Insurance',
      profession: 'Insurance Broker',
    });
    member2Id = member2.id;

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

  describe('quarterToPeriod', () => {
    it('should convert Q1 to correct period', () => {
      const period = calculator.quarterToPeriod({ year: 2024, quarter: 1 });

      expect(new Date(period.start).getMonth()).toBe(0); // January
      expect(new Date(period.end).getMonth()).toBe(2); // March
    });

    it('should convert Q2 to correct period', () => {
      const period = calculator.quarterToPeriod({ year: 2024, quarter: 2 });

      expect(new Date(period.start).getMonth()).toBe(3); // April
      expect(new Date(period.end).getMonth()).toBe(5); // June
    });

    it('should convert Q3 to correct period', () => {
      const period = calculator.quarterToPeriod({ year: 2024, quarter: 3 });

      expect(new Date(period.start).getMonth()).toBe(6); // July
      expect(new Date(period.end).getMonth()).toBe(8); // September
    });

    it('should convert Q4 to correct period', () => {
      const period = calculator.quarterToPeriod({ year: 2024, quarter: 4 });

      expect(new Date(period.start).getMonth()).toBe(9); // October
      expect(new Date(period.end).getMonth()).toBe(11); // December
    });
  });

  describe('getMemberEngagement', () => {
    it('should calculate member engagement', async () => {
      // Create referrals
      await trackingRepo.create({ toMemberId: member1Id, contactId }, member2Id);
      await trackingRepo.create({ toMemberId: member2Id, contactId }, member1Id);

      const period = { start: Date.now() - 86400000, end: Date.now() + 86400000 };
      const engagement = await calculator.getMemberEngagement(member1Id, period);

      expect(engagement.memberId).toBe(member1Id);
      expect(engagement.memberName).toBe('John Smith');
      expect(engagement.referralsReceived).toBe(1);
      expect(engagement.referralsGiven).toBe(1);
    });

    it('should throw for non-existent member', async () => {
      const period = { start: Date.now() - 86400000, end: Date.now() + 86400000 };

      await expect(
        calculator.getMemberEngagement('non-existent', period)
      ).rejects.toThrow('Member not found');
    });

    it('should calculate engagement score', async () => {
      const period = { start: Date.now() - 86400000, end: Date.now() + 86400000 };
      const engagement = await calculator.getMemberEngagement(member1Id, period);

      expect(engagement.engagementScore).toBeGreaterThanOrEqual(0);
      expect(engagement.engagementScore).toBeLessThanOrEqual(1);
    });
  });

  describe('getAllMemberEngagement', () => {
    it('should get engagement for all members', async () => {
      const period = { start: Date.now() - 86400000, end: Date.now() + 86400000 };
      const engagements = await calculator.getAllMemberEngagement(period);

      expect(engagements).toHaveLength(2);
    });

    it('should sort by engagement score', async () => {
      // Create more referrals for member2
      await trackingRepo.create({ toMemberId: member1Id, contactId }, member2Id);
      await trackingRepo.create({ toMemberId: member1Id, contactId }, member2Id);

      const period = { start: Date.now() - 86400000, end: Date.now() + 86400000 };
      const engagements = await calculator.getAllMemberEngagement(period);

      // member2 has more referrals given, should have higher score
      expect(engagements[0].referralsGiven).toBeGreaterThanOrEqual(engagements[1].referralsGiven);
    });
  });

  describe('getQuarterlyMetrics', () => {
    it('should calculate quarterly metrics', async () => {
      // Create referrals
      await trackingRepo.create({ toMemberId: member1Id, contactId }, member2Id);

      const metrics = await calculator.getQuarterlyMetrics({ year: 2024, quarter: 4 });

      expect(metrics.period).toBeDefined();
      expect(metrics.memberEngagement).toHaveLength(2);
    });

    it('should calculate conversion rate', async () => {
      // Get a current quarter
      const now = new Date();
      const currentQuarter = (Math.floor(now.getMonth() / 3) + 1) as 1 | 2 | 3 | 4;

      // Create referrals
      const r1 = await trackingRepo.create({ toMemberId: member1Id, contactId }, member2Id);
      await trackingRepo.create({ toMemberId: member1Id, contactId }, member2Id);
      await trackingRepo.updateOutcome(r1.id, { outcome: 'converted' });

      const metrics = await calculator.getQuarterlyMetrics({
        year: now.getFullYear(),
        quarter: currentQuarter,
      });

      expect(metrics.conversionRate).toBe(0.5);
    });
  });

  describe('getCrossReferralMatrix', () => {
    it('should build referral matrix', async () => {
      // Create cross-referrals
      await trackingRepo.create({ toMemberId: member1Id, contactId }, member2Id);
      await trackingRepo.create({ toMemberId: member2Id, contactId }, member1Id);

      const period = { start: Date.now() - 86400000, end: Date.now() + 86400000 };
      const matrix = await calculator.getCrossReferralMatrix(period);

      expect(matrix.members).toHaveLength(2);
      expect(matrix.matrix.length).toBe(2);
      expect(matrix.matrix[0].length).toBe(2);
    });

    it('should count referrals correctly', async () => {
      // Multiple referrals from member2 to member1
      await trackingRepo.create({ toMemberId: member1Id, contactId }, member2Id);
      await trackingRepo.create({ toMemberId: member1Id, contactId }, member2Id);

      const period = { start: Date.now() - 86400000, end: Date.now() + 86400000 };
      const matrix = await calculator.getCrossReferralMatrix(period);

      // Find the cell for member2 -> member1
      const member2Idx = matrix.members.findIndex((m) => m.id === member2Id);
      const member1Idx = matrix.members.findIndex((m) => m.id === member1Id);

      expect(matrix.matrix[member2Idx][member1Idx]).toBe(2);
    });
  });

  describe('getOpportunityFunnel', () => {
    it('should calculate funnel metrics', async () => {
      // Create referrals with different outcomes
      const r1 = await trackingRepo.create({ toMemberId: member1Id, contactId }, member2Id);
      const r2 = await trackingRepo.create({ toMemberId: member1Id, contactId }, member2Id);
      await trackingRepo.updateOutcome(r1.id, { outcome: 'converted' });
      await trackingRepo.updateOutcome(r2.id, { outcome: 'declined' });

      const period = { start: Date.now() - 86400000, end: Date.now() + 86400000 };
      const funnel = await calculator.getOpportunityFunnel(period);

      expect(funnel.referred).toBe(2);
      expect(funnel.converted).toBe(1);
      expect(funnel.dismissed).toBe(1);
    });
  });
});
