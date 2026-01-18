import { describe, it, expect } from 'vitest';
import { AlertBuilder } from '../../../../src/services/alerts/alert-builder.js';
import type { OpportunityWithDetails } from '../../../../src/services/alerts/types.js';

describe('AlertBuilder', () => {
  const builder = new AlertBuilder();

  const createOpportunity = (
    overrides: Partial<OpportunityWithDetails> = {}
  ): OpportunityWithDetails => ({
    id: 'opp-1',
    contactId: 'contact-1',
    contactName: 'John Doe',
    memberId: 'member-1',
    memberName: 'Sarah Smith',
    triggerType: 'job_change',
    triggerDescription: 'Started new role as VP of Operations at TechCorp',
    priority: 'high',
    status: 'pending',
    confidence: 0.9,
    suggestedAction: 'Congratulate them on their new role.',
    referralLanguage: 'Sarah helps businesses protect their assets.',
    metadata: {
      triggerDetails: {
        newTitle: 'VP of Operations',
        newCompany: 'TechCorp',
      },
      contactInfo: {
        company: 'TechCorp',
        jobTitle: 'VP of Operations',
        email: 'john.doe@techcorp.com',
        phone: '+15551234567',
        linkedInUrl: 'https://linkedin.com/in/johndoe',
      },
      matchScore: 0.85,
      matchReason: 'Job change detected',
      sources: ['linkedin'],
    },
    createdAt: new Date('2024-01-15'),
    updatedAt: new Date('2024-01-15'),
    sentAt: null,
    viewedAt: null,
    expiresAt: new Date('2024-02-15'),
    member: {
      id: 'member-1',
      name: 'Sarah Smith',
      businessName: 'Smith Insurance',
    },
    contact: {
      id: 'contact-1',
      name: 'John Doe',
      company: 'TechCorp',
      jobTitle: 'VP of Operations',
      linkedInUrl: 'https://linkedin.com/in/johndoe',
    },
    ...overrides,
  });

  describe('fromOpportunity', () => {
    it('should create alert from opportunity', () => {
      const opp = createOpportunity();
      const alert = builder.fromOpportunity(opp);

      expect(alert.id).toBeTruthy();
      expect(alert.opportunityId).toBe('opp-1');
      expect(alert.type).toBe('high_priority');
      expect(alert.priority).toBe('high');
      expect(alert.createdAt).toBeGreaterThan(0);
      expect(alert.sentAt).toBeNull();
    });

    it('should include correct title', () => {
      const opp = createOpportunity();
      const alert = builder.fromOpportunity(opp);

      expect(alert.title).toBe('Referral opportunity: John Doe → Smith Insurance');
    });

    it('should include correct summary', () => {
      const opp = createOpportunity();
      const alert = builder.fromOpportunity(opp);

      expect(alert.summary).toContain('John Doe');
      expect(alert.summary).toContain('Job Change');
      expect(alert.summary).toContain('VP of Operations');
    });

    it('should include alert details', () => {
      const opp = createOpportunity();
      const alert = builder.fromOpportunity(opp);

      expect(alert.details.contactName).toBe('John Doe');
      expect(alert.details.contactCompany).toBe('TechCorp');
      expect(alert.details.memberName).toBe('Sarah Smith');
      expect(alert.details.memberBusiness).toBe('Smith Insurance');
      expect(alert.details.matchScore).toBe(0.85);
      expect(alert.details.linkedInUrl).toBe('https://linkedin.com/in/johndoe');
    });

    it('should use suggested language for suggestedLanguage field', () => {
      const opp = createOpportunity();
      const alert = builder.fromOpportunity(opp);

      expect(alert.details.suggestedLanguage).toBe('Sarah helps businesses protect their assets.');
    });

    it('should fall back to suggestedAction when referralLanguage is null', () => {
      const opp = createOpportunity({ referralLanguage: null });
      const alert = builder.fromOpportunity(opp);

      expect(alert.details.suggestedLanguage).toBe('Congratulate them on their new role.');
    });

    it('should set type to new_opportunity for medium priority', () => {
      const opp = createOpportunity({ confidence: 0.7 });
      const alert = builder.fromOpportunity(opp);

      expect(alert.type).toBe('new_opportunity');
      expect(alert.priority).toBe('medium');
    });

    it('should set type to new_opportunity for low priority', () => {
      const opp = createOpportunity({ confidence: 0.5 });
      const alert = builder.fromOpportunity(opp);

      expect(alert.type).toBe('new_opportunity');
      expect(alert.priority).toBe('low');
    });
  });

  describe('formatAlertTitle', () => {
    it('should format title with contact and member business', () => {
      const opp = createOpportunity();
      const title = builder.formatAlertTitle(opp);

      expect(title).toBe('Referral opportunity: John Doe → Smith Insurance');
    });

    it('should use contact name from opportunity when contact object missing', () => {
      const opp = createOpportunity({ contact: undefined });
      const title = builder.formatAlertTitle(opp);

      expect(title).toContain('John Doe');
    });

    it('should use member name when business name not available', () => {
      const opp = createOpportunity({ member: undefined });
      const title = builder.formatAlertTitle(opp);

      expect(title).toContain('Sarah Smith');
    });
  });

  describe('formatAlertSummary', () => {
    it('should include contact name and trigger info', () => {
      const opp = createOpportunity();
      const summary = builder.formatAlertSummary(opp);

      expect(summary).toContain('John Doe');
      expect(summary).toContain('Job Change');
      expect(summary).toContain('VP of Operations');
    });

    it('should handle different trigger types', () => {
      const opp = createOpportunity({
        triggerType: 'life_event',
        triggerDescription: 'Birthday coming up',
      });
      const summary = builder.formatAlertSummary(opp);

      expect(summary).toContain('Life Event');
      expect(summary).toContain('Birthday');
    });
  });

  describe('determinePriority', () => {
    it('should return high for score >= 0.8', () => {
      expect(builder.determinePriority(0.8)).toBe('high');
      expect(builder.determinePriority(0.9)).toBe('high');
      expect(builder.determinePriority(1.0)).toBe('high');
    });

    it('should return medium for 0.6 <= score < 0.8', () => {
      expect(builder.determinePriority(0.6)).toBe('medium');
      expect(builder.determinePriority(0.7)).toBe('medium');
      expect(builder.determinePriority(0.79)).toBe('medium');
    });

    it('should return low for score < 0.6', () => {
      expect(builder.determinePriority(0.5)).toBe('low');
      expect(builder.determinePriority(0.3)).toBe('low');
      expect(builder.determinePriority(0.0)).toBe('low');
    });
  });

  describe('buildDigest', () => {
    it('should create digest from opportunities', () => {
      const opps = [
        createOpportunity({ id: '1', confidence: 0.9 }),
        createOpportunity({ id: '2', confidence: 0.7 }),
      ];

      const digest = builder.buildDigest(opps, { start: 1000, end: 2000 });

      expect(digest.id).toBeTruthy();
      expect(digest.alerts).toHaveLength(2);
      expect(digest.period.start).toBe(1000);
      expect(digest.period.end).toBe(2000);
      expect(digest.createdAt).toBeGreaterThan(0);
    });

    it('should sort alerts by priority (high first)', () => {
      const opps = [
        createOpportunity({ id: '1', confidence: 0.5 }), // low
        createOpportunity({ id: '2', confidence: 0.9 }), // high
        createOpportunity({ id: '3', confidence: 0.7 }), // medium
      ];

      const digest = builder.buildDigest(opps, { start: 1000, end: 2000 });

      expect(digest.alerts[0].priority).toBe('high');
      expect(digest.alerts[1].priority).toBe('medium');
      expect(digest.alerts[2].priority).toBe('low');
    });

    it('should calculate summary statistics', () => {
      const opps = [
        createOpportunity({
          id: '1',
          confidence: 0.9,
          member: { id: 'm1', name: 'Sarah', businessName: 'Sarah Inc' },
        }),
        createOpportunity({
          id: '2',
          confidence: 0.85,
          member: { id: 'm1', name: 'Sarah', businessName: 'Sarah Inc' },
        }),
        createOpportunity({
          id: '3',
          confidence: 0.7,
          member: { id: 'm2', name: 'Tom', businessName: 'Tom Inc' },
        }),
      ];

      const digest = builder.buildDigest(opps, { start: 1000, end: 2000 });

      expect(digest.summary.totalOpportunities).toBe(3);
      expect(digest.summary.highPriorityCount).toBe(2);
      expect(digest.summary.byMember).toHaveLength(2);
    });

    it('should group opportunities by member', () => {
      const opps = [
        createOpportunity({
          id: '1',
          memberName: 'Sarah',
          member: { id: 'm1', name: 'Sarah', businessName: 'Sarah Inc' },
        }),
        createOpportunity({
          id: '2',
          memberName: 'Sarah',
          member: { id: 'm1', name: 'Sarah', businessName: 'Sarah Inc' },
        }),
        createOpportunity({
          id: '3',
          memberName: 'Tom',
          member: { id: 'm2', name: 'Tom', businessName: 'Tom Inc' },
        }),
      ];

      const digest = builder.buildDigest(opps, { start: 1000, end: 2000 });

      const sarahEntry = digest.summary.byMember.find((m) => m.memberName === 'Sarah');
      const tomEntry = digest.summary.byMember.find((m) => m.memberName === 'Tom');

      expect(sarahEntry?.count).toBe(2);
      expect(tomEntry?.count).toBe(1);
    });

    it('should handle empty opportunities', () => {
      const digest = builder.buildDigest([], { start: 1000, end: 2000 });

      expect(digest.alerts).toHaveLength(0);
      expect(digest.summary.totalOpportunities).toBe(0);
      expect(digest.summary.highPriorityCount).toBe(0);
    });
  });
});
