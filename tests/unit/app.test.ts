import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { Application } from '../../src/app.js';

describe('Application', () => {
  let app: Application;

  beforeEach(() => {
    app = new Application();
  });

  afterEach(async () => {
    if (app.getStatus() === 'running') {
      await app.shutdown();
    }
  });

  describe('lifecycle', () => {
    it('should start as uninitialized', () => {
      expect(app.getStatus()).toBe('uninitialized');
    });

    it('should initialize successfully', async () => {
      await app.initialize({ isTest: true });
      expect(app.getStatus()).toBe('running');
    });

    it('should throw if already running', async () => {
      await app.initialize({ isTest: true });
      await expect(app.initialize({ isTest: true })).rejects.toThrow('already running');
    });

    it('should shutdown successfully', async () => {
      await app.initialize({ isTest: true });
      await app.shutdown();
      expect(app.getStatus()).toBe('stopped');
    });

    it('should throw when getting container if not initialized', () => {
      expect(() => app.getContainer()).toThrow('not initialized');
    });
  });

  describe('getContainer', () => {
    it('should return container when initialized', async () => {
      await app.initialize({ isTest: true });
      const container = app.getContainer();

      expect(container.db).toBeDefined();
      expect(container.repositories).toBeDefined();
      expect(container.services).toBeDefined();
    });
  });

  describe('scanForOpportunities', () => {
    it('should return empty array when no contacts', async () => {
      await app.initialize({ isTest: true });
      const opportunities = await app.scanForOpportunities();
      expect(opportunities).toEqual([]);
    });
  });

  describe('createAlerts', () => {
    it('should create alerts from opportunities', async () => {
      await app.initialize({ isTest: true });

      const opportunities = [
        {
          id: 'opp-1',
          contactId: 'c1',
          contactName: 'John Doe',
          memberId: 'm1',
          memberName: 'Sarah Smith',
          triggerType: 'job_change' as const,
          triggerDescription: 'New job',
          priority: 'high' as const,
          status: 'pending' as const,
          confidence: 0.9,
          suggestedAction: 'Reach out',
          referralLanguage: 'Sarah helps...',
          metadata: {
            triggerDetails: {},
            contactInfo: {
              company: 'TechCorp',
              jobTitle: 'VP',
              email: null,
              phone: null,
              linkedInUrl: null,
            },
            matchScore: 0.85,
            matchReason: 'Test',
            sources: [],
          },
          createdAt: new Date(),
          updatedAt: new Date(),
          sentAt: null,
          viewedAt: null,
          expiresAt: null,
        },
      ];

      const alerts = app.createAlerts(opportunities);

      expect(alerts).toHaveLength(1);
      expect(alerts[0].opportunityId).toBe('opp-1');
    });
  });

  describe('createDigest', () => {
    it('should create digest from opportunities', async () => {
      await app.initialize({ isTest: true });

      const opportunities = [
        {
          id: 'opp-1',
          contactId: 'c1',
          contactName: 'John Doe',
          memberId: 'm1',
          memberName: 'Sarah Smith',
          triggerType: 'job_change' as const,
          triggerDescription: 'New job',
          priority: 'high' as const,
          status: 'pending' as const,
          confidence: 0.9,
          suggestedAction: 'Reach out',
          referralLanguage: null,
          metadata: {
            triggerDetails: {},
            contactInfo: {
              company: null,
              jobTitle: null,
              email: null,
              phone: null,
              linkedInUrl: null,
            },
            matchScore: 0.85,
            matchReason: 'Test',
            sources: [],
          },
          createdAt: new Date(),
          updatedAt: new Date(),
          sentAt: null,
          viewedAt: null,
          expiresAt: null,
        },
      ];

      const period = { start: Date.now() - 86400000, end: Date.now() };
      const digest = app.createDigest(opportunities, period);

      expect(digest.alerts).toHaveLength(1);
      expect(digest.summary.totalOpportunities).toBe(1);
    });
  });

  describe('recordReferral', () => {
    it('should record a referral', async () => {
      await app.initialize({ isTest: true });

      const container = app.getContainer();
      const member = await container.repositories.member.create({
        name: 'Test Member',
        businessName: 'Test Business',
        profession: 'Tester',
      });

      const contact = await container.repositories.contact.create({
        name: 'Test Contact',
        firstName: 'Test',
        lastName: 'Contact',
        email: 'test@example.com',
        phone: null,
        company: null,
        jobTitle: null,
        linkedInId: null,
        linkedInUrl: null,
        estimatedBirthYear: null,
        location: null,
        source: 'test',
        sourceId: null,
        metadata: {},
        lastInteractionAt: null,
      });

      const referral = await app.recordReferral(
        {
          toMemberId: member.id,
          contactId: contact.id,
          notes: 'Test referral',
        },
        member.id
      );

      expect(referral.id).toBeTruthy();
      expect(referral.outcome).toBe('pending');
    });
  });

  describe('generateQuarterlyReport', () => {
    it('should generate quarterly report', async () => {
      await app.initialize({ isTest: true });

      const report = await app.generateQuarterlyReport({ year: 2024, quarter: 4 });

      expect(report.title).toContain('Q4 2024');
      expect(report.content).toBeTruthy();
    });
  });

  describe('generateMemberReport', () => {
    it('should generate member report', async () => {
      await app.initialize({ isTest: true });

      const container = app.getContainer();
      const member = await container.repositories.member.create({
        name: 'Test Member',
        businessName: 'Test Business',
        profession: 'Tester',
      });

      const period = { start: Date.now() - 86400000, end: Date.now() };
      const report = await app.generateMemberReport(member.id, period);

      expect(report.title).toContain('Test Member');
      expect(report.content).toBeTruthy();
    });
  });
});
