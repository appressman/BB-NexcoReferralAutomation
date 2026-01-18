import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { ReportGenerator } from '../../../../src/services/reporting/report-generator.js';
import { MetricsCalculator } from '../../../../src/services/reporting/metrics-calculator.js';
import { MemberRepository } from '../../../../src/domain/member/repository.js';
import { ContactRepository } from '../../../../src/domain/contact/repository.js';
import { TrackingRepository } from '../../../../src/domain/tracking/repository.js';
import { createTestDatabase, type DrizzleDB } from '../../../../src/db/connection.js';
import { runMigrations } from '../../../../src/db/migrate.js';
import Database from 'better-sqlite3';

describe('ReportGenerator', () => {
  let db: DrizzleDB;
  let generator: ReportGenerator;
  let calculator: MetricsCalculator;
  let memberRepo: MemberRepository;
  let contactRepo: ContactRepository;
  let trackingRepo: TrackingRepository;
  let member1Id: string;
  let member2Id: string;
  let contactId: string;

  beforeEach(async () => {
    db = createTestDatabase();
    runMigrations(db);
    calculator = new MetricsCalculator({ db });
    generator = new ReportGenerator(calculator);
    memberRepo = new MemberRepository(db);
    contactRepo = new ContactRepository(db);
    trackingRepo = new TrackingRepository(db);

    // Create test data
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

    // Create some referrals
    await trackingRepo.create({ toMemberId: member1Id, contactId }, member2Id);
  });

  afterEach(() => {
    const sqliteDb = (db as unknown as { $client: Database.Database }).$client;
    if (sqliteDb && typeof sqliteDb.close === 'function') {
      sqliteDb.close();
    }
  });

  describe('generateQuarterlyReport', () => {
    it('should generate text report', async () => {
      const report = await generator.generateQuarterlyReport(
        { year: 2024, quarter: 4 },
        { format: 'text' }
      );

      expect(report.title).toContain('Q4 2024');
      expect(report.format).toBe('text');
      expect(report.content).toContain('QUARTERLY');
      expect(report.generatedAt).toBeGreaterThan(0);
    });

    it('should generate HTML report', async () => {
      const report = await generator.generateQuarterlyReport(
        { year: 2024, quarter: 4 },
        { format: 'html' }
      );

      expect(report.format).toBe('html');
      expect(report.content).toContain('<html>');
      expect(report.content).toContain('Q4 2024');
    });

    it('should generate JSON report', async () => {
      const report = await generator.generateQuarterlyReport(
        { year: 2024, quarter: 4 },
        { format: 'json' }
      );

      expect(report.format).toBe('json');
      const parsed = JSON.parse(report.content);
      expect(parsed.quarter.year).toBe(2024);
      expect(parsed.quarter.quarter).toBe(4);
    });

    it('should include member engagement when details enabled', async () => {
      const report = await generator.generateQuarterlyReport(
        { year: 2024, quarter: 4 },
        { format: 'text', includeDetails: true }
      );

      expect(report.content).toContain('MEMBER ENGAGEMENT');
      expect(report.content).toContain('John Smith');
    });

    it('should include metrics in report', async () => {
      const report = await generator.generateQuarterlyReport(
        { year: 2024, quarter: 4 }
      );

      expect(report.metrics).toBeDefined();
      expect(report.metrics.period).toBeDefined();
      expect(report.metrics.memberEngagement.length).toBeGreaterThan(0);
    });
  });

  describe('generateMemberReport', () => {
    it('should generate text member report', async () => {
      const period = { start: Date.now() - 86400000, end: Date.now() + 86400000 };
      const report = await generator.generateMemberReport(member1Id, period, { format: 'text' });

      expect(report.title).toContain('John Smith');
      expect(report.format).toBe('text');
      expect(report.content).toContain('MEMBER REPORT');
      expect(report.content).toContain('John Smith');
    });

    it('should generate HTML member report', async () => {
      const period = { start: Date.now() - 86400000, end: Date.now() + 86400000 };
      const report = await generator.generateMemberReport(member1Id, period, { format: 'html' });

      expect(report.format).toBe('html');
      expect(report.content).toContain('<html>');
      expect(report.content).toContain('John Smith');
    });

    it('should generate JSON member report', async () => {
      const period = { start: Date.now() - 86400000, end: Date.now() + 86400000 };
      const report = await generator.generateMemberReport(member1Id, period, { format: 'json' });

      expect(report.format).toBe('json');
      const parsed = JSON.parse(report.content);
      expect(parsed.engagement.memberName).toBe('John Smith');
    });

    it('should include statistics', async () => {
      const period = { start: Date.now() - 86400000, end: Date.now() + 86400000 };
      const report = await generator.generateMemberReport(member1Id, period, { format: 'text' });

      expect(report.content).toContain('STATISTICS');
      expect(report.content).toContain('Referrals Received');
      expect(report.content).toContain('Referrals Given');
    });
  });

  describe('generateMatrixReport', () => {
    it('should generate text matrix report', async () => {
      const period = { start: Date.now() - 86400000, end: Date.now() + 86400000 };
      const report = await generator.generateMatrixReport(period, { format: 'text' });

      expect(report.title).toBe('Cross-Referral Matrix');
      expect(report.format).toBe('text');
      expect(report.content).toContain('CROSS-REFERRAL MATRIX');
    });

    it('should generate HTML matrix report', async () => {
      const period = { start: Date.now() - 86400000, end: Date.now() + 86400000 };
      const report = await generator.generateMatrixReport(period, { format: 'html' });

      expect(report.format).toBe('html');
      expect(report.content).toContain('<html>');
      expect(report.content).toContain('table');
    });

    it('should generate JSON matrix report', async () => {
      const period = { start: Date.now() - 86400000, end: Date.now() + 86400000 };
      const report = await generator.generateMatrixReport(period, { format: 'json' });

      expect(report.format).toBe('json');
      const parsed = JSON.parse(report.content);
      expect(parsed.matrix.members).toBeDefined();
      expect(parsed.matrix.matrix).toBeDefined();
    });

    it('should include member names', async () => {
      const period = { start: Date.now() - 86400000, end: Date.now() + 86400000 };
      const report = await generator.generateMatrixReport(period, { format: 'text' });

      expect(report.content).toContain('John Smith');
      expect(report.content).toContain('Sarah Johnson');
    });
  });
});
