import { describe, it, expect } from 'vitest';
import { AlertFormatter } from '../../../../src/services/alerts/alert-formatter.js';
import type { ReferralOpportunity } from '../../../../src/services/alerts/types.js';

describe('AlertFormatter', () => {
  const formatter = new AlertFormatter();

  const createOpportunity = (
    overrides: Partial<ReferralOpportunity> = {}
  ): ReferralOpportunity => ({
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
    suggestedAction: 'Congratulate them on their new role. Career transitions create opportunities.',
    referralLanguage: 'Sarah helps businesses protect their assets with comprehensive insurance solutions.',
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
      sources: ['linkedin', 'nexco'],
    },
    createdAt: new Date('2024-01-15'),
    updatedAt: new Date('2024-01-15'),
    sentAt: null,
    viewedAt: null,
    expiresAt: new Date('2024-02-15'),
    ...overrides,
  });

  describe('formatPlainText', () => {
    it('should format opportunity as plain text', () => {
      const opp = createOpportunity();
      const text = formatter.formatPlainText(opp);

      expect(text).toContain('John Doe');
      expect(text).toContain('Job Change');
      expect(text).toContain('TechCorp');
    });

    it('should include suggested action', () => {
      const opp = createOpportunity();
      const text = formatter.formatPlainText(opp, { includeActionSuggestions: true });

      expect(text).toContain('Congratulate');
    });

    it('should include contact details when requested', () => {
      const opp = createOpportunity();
      const text = formatter.formatPlainText(opp, { includeContactDetails: true });

      expect(text).toContain('john.doe@techcorp.com');
      expect(text).toContain('+15551234567');
    });

    it('should include referral language when requested', () => {
      const opp = createOpportunity();
      const text = formatter.formatPlainText(opp, { includeReferralLanguage: true });

      expect(text).toContain('Sarah helps');
    });

    it('should truncate long text when maxLength specified', () => {
      const opp = createOpportunity({
        triggerDescription: 'A'.repeat(500),
      });
      const text = formatter.formatPlainText(opp, { maxLength: 200 });

      expect(text.length).toBeLessThanOrEqual(200);
    });
  });

  describe('formatHtml', () => {
    it('should format opportunity as HTML', () => {
      const opp = createOpportunity();
      const html = formatter.formatHtml(opp);

      expect(html).toContain('<');
      expect(html).toContain('John Doe');
      expect(html).toContain('TechCorp');
    });

    it('should include styling classes', () => {
      const opp = createOpportunity({ priority: 'high' });
      const html = formatter.formatHtml(opp);

      expect(html).toContain('priority-high');
    });

    it('should include links for contact info', () => {
      const opp = createOpportunity();
      const html = formatter.formatHtml(opp, { includeContactDetails: true });

      expect(html).toContain('mailto:john.doe@techcorp.com');
      expect(html).toContain('linkedin.com/in/johndoe');
    });

    it('should escape HTML entities', () => {
      const opp = createOpportunity({
        contactName: 'John <script>alert("xss")</script> Doe',
      });
      const html = formatter.formatHtml(opp);

      expect(html).not.toContain('<script>');
      expect(html).toContain('&lt;script&gt;');
    });
  });

  describe('formatMarkdown', () => {
    it('should format opportunity as markdown', () => {
      const opp = createOpportunity();
      const md = formatter.formatMarkdown(opp);

      expect(md).toContain('**');
      expect(md).toContain('John Doe');
    });

    it('should use proper markdown headers', () => {
      const opp = createOpportunity();
      const md = formatter.formatMarkdown(opp);

      expect(md).toMatch(/^#+\s/m);
    });

    it('should format contact info as list', () => {
      const opp = createOpportunity();
      const md = formatter.formatMarkdown(opp, { includeContactDetails: true });

      expect(md).toContain('- ');
    });
  });

  describe('formatEmailSubject', () => {
    it('should generate appropriate subject for job_change', () => {
      const opp = createOpportunity({ triggerType: 'job_change' });
      const subject = formatter.formatEmailSubject(opp);

      expect(subject).toContain('John Doe');
      expect(subject.length).toBeLessThan(100);
    });

    it('should generate appropriate subject for life_event', () => {
      const opp = createOpportunity({
        triggerType: 'life_event',
        triggerDescription: 'Birthday coming up',
      });
      const subject = formatter.formatEmailSubject(opp);

      expect(subject.length).toBeGreaterThan(0);
    });

    it('should indicate priority for high priority items', () => {
      const opp = createOpportunity({ priority: 'high' });
      const subject = formatter.formatEmailSubject(opp);

      expect(subject).toContain('[High Priority]');
    });
  });

  describe('formatSmsBody', () => {
    it('should format for SMS constraints', () => {
      const opp = createOpportunity();
      const sms = formatter.formatSmsBody(opp);

      expect(sms.length).toBeLessThanOrEqual(160);
    });

    it('should include essential information', () => {
      const opp = createOpportunity();
      const sms = formatter.formatSmsBody(opp);

      expect(sms).toContain('John Doe');
    });
  });

  describe('format', () => {
    it('should format based on specified format type', () => {
      const opp = createOpportunity();

      const plain = formatter.format(opp, { format: 'plain' });
      const html = formatter.format(opp, { format: 'html' });
      const md = formatter.format(opp, { format: 'markdown' });

      expect(plain).not.toContain('<');
      expect(html).toContain('<');
      expect(md).toContain('**');
    });
  });

  describe('formatBatch', () => {
    it('should format multiple opportunities', () => {
      const opps = [
        createOpportunity({ id: '1', contactName: 'John' }),
        createOpportunity({ id: '2', contactName: 'Jane' }),
      ];

      const formatted = formatter.formatBatch(opps);

      expect(formatted).toContain('John');
      expect(formatted).toContain('Jane');
    });

    it('should include summary header', () => {
      const opps = [
        createOpportunity({ id: '1' }),
        createOpportunity({ id: '2' }),
      ];

      const formatted = formatter.formatBatch(opps);

      expect(formatted).toContain('2');
    });
  });

  describe('getPriorityLabel', () => {
    it('should return correct labels', () => {
      expect(formatter.getPriorityLabel('high')).toBe('High Priority');
      expect(formatter.getPriorityLabel('medium')).toBe('Medium Priority');
      expect(formatter.getPriorityLabel('low')).toBe('Low Priority');
    });
  });

  describe('getTriggerTypeLabel', () => {
    it('should return human-readable labels', () => {
      expect(formatter.getTriggerTypeLabel('job_change')).toBe('Job Change');
      expect(formatter.getTriggerTypeLabel('life_event')).toBe('Life Event');
      expect(formatter.getTriggerTypeLabel('company_milestone')).toBe('Company Milestone');
      expect(formatter.getTriggerTypeLabel('keyword_match')).toBe('Keyword Match');
      expect(formatter.getTriggerTypeLabel('age_based')).toBe('Age-Based Trigger');
    });
  });
});
