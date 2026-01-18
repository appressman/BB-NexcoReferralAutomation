import { describe, it, expect, beforeEach } from 'vitest';
import { NotificationService } from '../../../../src/services/notifications/notification-service.js';
import { MockEmailSender } from '../../../../src/services/notifications/email-sender.js';
import type { Alert, AlertDigest } from '../../../../src/services/alerts/types.js';

describe('NotificationService', () => {
  let emailSender: MockEmailSender;
  let notificationService: NotificationService;
  const recipientEmail = 'recipient@example.com';

  beforeEach(() => {
    emailSender = new MockEmailSender();
    notificationService = new NotificationService({
      emailSender,
      recipientEmail,
    });
  });

  const createAlert = (overrides: Partial<Alert> = {}): Alert => ({
    id: 'alert-1',
    opportunityId: 'opp-1',
    type: 'high_priority',
    priority: 'high',
    title: 'Referral opportunity: John Doe → Smith Insurance',
    summary: 'John Doe - Job Change: Started new role as VP at TechCorp',
    details: {
      contactName: 'John Doe',
      contactCompany: 'TechCorp',
      contactTitle: 'VP of Operations',
      memberName: 'Sarah Smith',
      memberBusiness: 'Smith Insurance',
      triggerReason: 'Started new role as VP of Operations',
      matchScore: 0.85,
      suggestedLanguage: 'Congratulate them on their new role.',
      contactUrl: null,
      linkedInUrl: 'https://linkedin.com/in/johndoe',
    },
    createdAt: Date.now(),
    sentAt: null,
    ...overrides,
  });

  const createDigest = (overrides: Partial<AlertDigest> = {}): AlertDigest => ({
    id: 'digest-1',
    alerts: [
      createAlert({ id: 'a1', priority: 'high' }),
      createAlert({ id: 'a2', priority: 'medium' }),
    ],
    period: { start: 1000, end: 2000 },
    summary: {
      totalOpportunities: 2,
      byMember: [{ memberName: 'Sarah Smith', count: 2 }],
      highPriorityCount: 1,
    },
    createdAt: Date.now(),
    ...overrides,
  });

  describe('sendAlert', () => {
    it('should send alert email', async () => {
      const alert = createAlert();

      const result = await notificationService.sendAlert(alert);

      expect(result).toBe(true);
      const sentEmails = emailSender.getSentEmails();
      expect(sentEmails).toHaveLength(1);
    });

    it('should send to correct recipient', async () => {
      const alert = createAlert();

      await notificationService.sendAlert(alert);

      const sentEmails = emailSender.getSentEmails();
      expect(sentEmails[0].to).toBe(recipientEmail);
    });

    it('should include alert title in subject', async () => {
      const alert = createAlert();

      await notificationService.sendAlert(alert);

      const sentEmails = emailSender.getSentEmails();
      expect(sentEmails[0].subject).toContain('John Doe');
      expect(sentEmails[0].subject).toContain('Smith Insurance');
    });

    it('should include High Priority prefix for high priority alerts', async () => {
      const alert = createAlert({ priority: 'high' });

      await notificationService.sendAlert(alert);

      const sentEmails = emailSender.getSentEmails();
      expect(sentEmails[0].subject).toContain('[High Priority]');
    });

    it('should not include priority prefix for non-high alerts', async () => {
      const alert = createAlert({ priority: 'medium' });

      await notificationService.sendAlert(alert);

      const sentEmails = emailSender.getSentEmails();
      expect(sentEmails[0].subject).not.toContain('[High Priority]');
    });

    it('should include plain text body', async () => {
      const alert = createAlert();

      await notificationService.sendAlert(alert);

      const sentEmails = emailSender.getSentEmails();
      expect(sentEmails[0].text).toContain('John Doe');
      expect(sentEmails[0].text).toContain('TechCorp');
      expect(sentEmails[0].text).toContain('Sarah Smith');
    });

    it('should include HTML body', async () => {
      const alert = createAlert();

      await notificationService.sendAlert(alert);

      const sentEmails = emailSender.getSentEmails();
      expect(sentEmails[0].html).toContain('<html>');
      expect(sentEmails[0].html).toContain('John Doe');
      expect(sentEmails[0].html).toContain('priority-high');
    });

    it('should include LinkedIn URL when available', async () => {
      const alert = createAlert();

      await notificationService.sendAlert(alert);

      const sentEmails = emailSender.getSentEmails();
      expect(sentEmails[0].text).toContain('linkedin.com/in/johndoe');
      expect(sentEmails[0].html).toContain('linkedin.com/in/johndoe');
    });
  });

  describe('sendPendingAlerts', () => {
    it('should send multiple alerts', async () => {
      const alerts = [
        createAlert({ id: '1' }),
        createAlert({ id: '2' }),
        createAlert({ id: '3' }),
      ];

      const result = await notificationService.sendPendingAlerts(alerts);

      expect(result.totalAlerts).toBe(3);
      expect(result.sent).toBe(3);
      expect(result.failed).toBe(0);
      expect(emailSender.getSentEmails()).toHaveLength(3);
    });

    it('should return correct statistics', async () => {
      const alerts = [createAlert({ id: '1' }), createAlert({ id: '2' })];

      const result = await notificationService.sendPendingAlerts(alerts);

      expect(result.totalAlerts).toBe(2);
      expect(result.sent).toBe(2);
      expect(result.failed).toBe(0);
      expect(result.errors).toHaveLength(0);
    });

    it('should handle empty alerts array', async () => {
      const result = await notificationService.sendPendingAlerts([]);

      expect(result.totalAlerts).toBe(0);
      expect(result.sent).toBe(0);
      expect(result.failed).toBe(0);
    });
  });

  describe('sendDigest', () => {
    it('should send digest email', async () => {
      const digest = createDigest();

      const result = await notificationService.sendDigest(digest);

      expect(result).toBe(true);
      const sentEmails = emailSender.getSentEmails();
      expect(sentEmails).toHaveLength(1);
    });

    it('should include opportunity count in subject', async () => {
      const digest = createDigest();

      await notificationService.sendDigest(digest);

      const sentEmails = emailSender.getSentEmails();
      expect(sentEmails[0].subject).toContain('2 Opportunities');
    });

    it('should include high priority count in subject', async () => {
      const digest = createDigest();

      await notificationService.sendDigest(digest);

      const sentEmails = emailSender.getSentEmails();
      expect(sentEmails[0].subject).toContain('1 high priority');
    });

    it('should include summary in text body', async () => {
      const digest = createDigest();

      await notificationService.sendDigest(digest);

      const sentEmails = emailSender.getSentEmails();
      expect(sentEmails[0].text).toContain('Total Opportunities: 2');
      expect(sentEmails[0].text).toContain('High Priority: 1');
    });

    it('should include member breakdown', async () => {
      const digest = createDigest();

      await notificationService.sendDigest(digest);

      const sentEmails = emailSender.getSentEmails();
      expect(sentEmails[0].text).toContain('Sarah Smith');
    });

    it('should include HTML body', async () => {
      const digest = createDigest();

      await notificationService.sendDigest(digest);

      const sentEmails = emailSender.getSentEmails();
      expect(sentEmails[0].html).toContain('<html>');
      expect(sentEmails[0].html).toContain('Referral Digest');
      expect(sentEmails[0].html).toContain('table');
    });
  });
});
