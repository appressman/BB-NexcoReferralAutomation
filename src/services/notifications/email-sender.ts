/**
 * Email sender service
 * Sends emails via Resend API
 */

import { Resend } from 'resend';
import { emailConfig } from '../../config/email.js';

/**
 * Email message to send
 */
export interface EmailMessage {
  to: string | string[];
  subject: string;
  text?: string;
  html?: string;
}

/**
 * Result of sending an email
 */
export interface SendResult {
  success: boolean;
  messageId?: string;
  error?: string;
}

/**
 * Options for EmailSender
 */
export interface EmailSenderOptions {
  apiKey?: string;
  from?: string;
}

/**
 * Sends emails via Resend API
 */
export class EmailSender {
  protected resend: Resend | null;
  protected from: string;

  constructor(options?: EmailSenderOptions) {
    const apiKey = options?.apiKey ?? emailConfig.RESEND_API_KEY;
    this.from = options?.from ?? emailConfig.EMAIL_FROM;

    if (apiKey) {
      this.resend = new Resend(apiKey);
    } else {
      this.resend = null;
    }
  }

  /**
   * Send a single email
   */
  async send(email: EmailMessage): Promise<SendResult> {
    if (!this.resend) {
      return {
        success: false,
        error: 'Email not configured: missing API key',
      };
    }

    try {
      const response = await this.resend.emails.send({
        from: this.from,
        to: email.to,
        subject: email.subject,
        text: email.text,
        html: email.html,
      });

      if (response.error) {
        return {
          success: false,
          error: response.error.message,
        };
      }

      return {
        success: true,
        messageId: response.data?.id,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Send multiple emails
   */
  async sendBatch(emails: EmailMessage[]): Promise<SendResult[]> {
    const results: SendResult[] = [];

    for (const email of emails) {
      const result = await this.send(email);
      results.push(result);
    }

    return results;
  }
}

/**
 * Mock email sender for testing
 */
export class MockEmailSender extends EmailSender {
  private sentEmails: EmailMessage[] = [];

  constructor(options?: EmailSenderOptions) {
    super(options);
    this.resend = null; // Disable actual sending
  }

  /**
   * Send a single email (mock)
   */
  async send(email: EmailMessage): Promise<SendResult> {
    this.sentEmails.push({ ...email });
    return {
      success: true,
      messageId: `mock-${Date.now()}-${Math.random().toString(36).slice(2)}`,
    };
  }

  /**
   * Get all sent emails
   */
  getSentEmails(): EmailMessage[] {
    return [...this.sentEmails];
  }

  /**
   * Clear sent emails
   */
  clearSentEmails(): void {
    this.sentEmails = [];
  }
}
