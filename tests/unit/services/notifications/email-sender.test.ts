import { describe, it, expect, beforeEach } from 'vitest';
import { MockEmailSender } from '../../../../src/services/notifications/email-sender.js';
import type { EmailMessage } from '../../../../src/services/notifications/email-sender.js';

describe('MockEmailSender', () => {
  let sender: MockEmailSender;

  beforeEach(() => {
    sender = new MockEmailSender();
  });

  describe('send', () => {
    it('should store sent email and return success', async () => {
      const email: EmailMessage = {
        to: 'test@example.com',
        subject: 'Test Subject',
        text: 'Test body',
      };

      const result = await sender.send(email);

      expect(result.success).toBe(true);
      expect(result.messageId).toBeTruthy();
      expect(result.messageId).toContain('mock-');
    });

    it('should store email with HTML', async () => {
      const email: EmailMessage = {
        to: 'test@example.com',
        subject: 'Test Subject',
        text: 'Test body',
        html: '<p>Test body</p>',
      };

      const result = await sender.send(email);

      expect(result.success).toBe(true);
      const sentEmails = sender.getSentEmails();
      expect(sentEmails[0].html).toBe('<p>Test body</p>');
    });

    it('should handle multiple recipients', async () => {
      const email: EmailMessage = {
        to: ['test1@example.com', 'test2@example.com'],
        subject: 'Test Subject',
        text: 'Test body',
      };

      const result = await sender.send(email);

      expect(result.success).toBe(true);
      const sentEmails = sender.getSentEmails();
      expect(sentEmails[0].to).toEqual(['test1@example.com', 'test2@example.com']);
    });
  });

  describe('sendBatch', () => {
    it('should send multiple emails', async () => {
      const emails: EmailMessage[] = [
        { to: 'test1@example.com', subject: 'Subject 1', text: 'Body 1' },
        { to: 'test2@example.com', subject: 'Subject 2', text: 'Body 2' },
        { to: 'test3@example.com', subject: 'Subject 3', text: 'Body 3' },
      ];

      const results = await sender.sendBatch(emails);

      expect(results).toHaveLength(3);
      expect(results.every((r) => r.success)).toBe(true);
      expect(sender.getSentEmails()).toHaveLength(3);
    });
  });

  describe('getSentEmails', () => {
    it('should return all sent emails', async () => {
      await sender.send({ to: 'test1@example.com', subject: 'Sub 1', text: 'Body 1' });
      await sender.send({ to: 'test2@example.com', subject: 'Sub 2', text: 'Body 2' });

      const sentEmails = sender.getSentEmails();

      expect(sentEmails).toHaveLength(2);
      expect(sentEmails[0].to).toBe('test1@example.com');
      expect(sentEmails[1].to).toBe('test2@example.com');
    });

    it('should return copy of emails array', async () => {
      await sender.send({ to: 'test@example.com', subject: 'Sub', text: 'Body' });

      const emails1 = sender.getSentEmails();
      const emails2 = sender.getSentEmails();

      expect(emails1).not.toBe(emails2);
      expect(emails1).toEqual(emails2);
    });
  });

  describe('clearSentEmails', () => {
    it('should clear all sent emails', async () => {
      await sender.send({ to: 'test1@example.com', subject: 'Sub 1', text: 'Body 1' });
      await sender.send({ to: 'test2@example.com', subject: 'Sub 2', text: 'Body 2' });

      sender.clearSentEmails();

      expect(sender.getSentEmails()).toHaveLength(0);
    });
  });
});
