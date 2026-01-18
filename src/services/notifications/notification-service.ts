/**
 * Notification service
 * Manages sending alerts and notifications
 */

import type { Alert, AlertDigest } from '../alerts/types.js';
import type { EmailSender, EmailMessage } from './email-sender.js';
import { AlertFormatter } from '../alerts/alert-formatter.js';

/**
 * Result of notification operations
 */
export interface NotificationResult {
  totalAlerts: number;
  sent: number;
  failed: number;
  errors: string[];
}

/**
 * Options for NotificationService
 */
export interface NotificationServiceOptions {
  emailSender: EmailSender;
  recipientEmail: string;
  formatter?: AlertFormatter;
}

/**
 * Manages alert notifications
 */
export class NotificationService {
  private emailSender: EmailSender;
  private recipientEmail: string;
  private formatter: AlertFormatter;

  constructor(options: NotificationServiceOptions) {
    this.emailSender = options.emailSender;
    this.recipientEmail = options.recipientEmail;
    this.formatter = options.formatter ?? new AlertFormatter();
  }

  /**
   * Send a single alert notification
   */
  async sendAlert(alert: Alert): Promise<boolean> {
    const email = this.formatAlertEmail(alert);
    const result = await this.emailSender.send(email);
    return result.success;
  }

  /**
   * Send multiple pending alerts
   */
  async sendPendingAlerts(alerts: Alert[]): Promise<NotificationResult> {
    const result: NotificationResult = {
      totalAlerts: alerts.length,
      sent: 0,
      failed: 0,
      errors: [],
    };

    for (const alert of alerts) {
      try {
        const success = await this.sendAlert(alert);
        if (success) {
          result.sent++;
        } else {
          result.failed++;
          result.errors.push(`Failed to send alert ${alert.id}`);
        }
      } catch (error) {
        result.failed++;
        result.errors.push(
          `Error sending alert ${alert.id}: ${error instanceof Error ? error.message : 'Unknown error'}`
        );
      }
    }

    return result;
  }

  /**
   * Send a digest notification
   */
  async sendDigest(digest: AlertDigest): Promise<boolean> {
    const email = this.formatDigestEmail(digest);
    const result = await this.emailSender.send(email);
    return result.success;
  }

  /**
   * Format an alert as an email
   */
  private formatAlertEmail(alert: Alert): EmailMessage {
    const subject = this.formatAlertSubject(alert);
    const text = this.formatAlertText(alert);
    const html = this.formatAlertHtml(alert);

    return {
      to: this.recipientEmail,
      subject,
      text,
      html,
    };
  }

  /**
   * Format a digest as an email
   */
  private formatDigestEmail(digest: AlertDigest): EmailMessage {
    const subject = this.formatDigestSubject(digest);
    const text = this.formatDigestText(digest);
    const html = this.formatDigestHtml(digest);

    return {
      to: this.recipientEmail,
      subject,
      text,
      html,
    };
  }

  /**
   * Format alert email subject
   */
  private formatAlertSubject(alert: Alert): string {
    const priorityPrefix = alert.priority === 'high' ? '[High Priority] ' : '';
    return `${priorityPrefix}${alert.title}`;
  }

  /**
   * Format alert as plain text
   */
  private formatAlertText(alert: Alert): string {
    const lines: string[] = [];

    lines.push(alert.title);
    lines.push('='.repeat(alert.title.length));
    lines.push('');
    lines.push(`Priority: ${this.getPriorityLabel(alert.priority)}`);
    lines.push('');
    lines.push(alert.summary);
    lines.push('');
    lines.push('Details:');
    lines.push(`  Contact: ${alert.details.contactName}`);
    if (alert.details.contactCompany) {
      lines.push(`  Company: ${alert.details.contactCompany}`);
    }
    if (alert.details.contactTitle) {
      lines.push(`  Title: ${alert.details.contactTitle}`);
    }
    lines.push(`  Member: ${alert.details.memberName} (${alert.details.memberBusiness})`);
    lines.push('');
    lines.push(`Reason: ${alert.details.triggerReason}`);
    lines.push(`Match Score: ${Math.round(alert.details.matchScore * 100)}%`);
    lines.push('');
    lines.push(`Suggested Approach: ${alert.details.suggestedLanguage}`);

    if (alert.details.linkedInUrl) {
      lines.push('');
      lines.push(`LinkedIn: ${alert.details.linkedInUrl}`);
    }

    return lines.join('\n');
  }

  /**
   * Format alert as HTML
   */
  private formatAlertHtml(alert: Alert): string {
    const priorityClass = `priority-${alert.priority}`;

    return `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; }
    .alert { max-width: 600px; margin: 0 auto; padding: 20px; }
    .priority-high { border-left: 4px solid #dc3545; }
    .priority-medium { border-left: 4px solid #ffc107; }
    .priority-low { border-left: 4px solid #28a745; }
    h1 { margin-bottom: 10px; font-size: 20px; }
    .priority-badge { display: inline-block; padding: 4px 8px; border-radius: 4px; font-size: 12px; font-weight: bold; }
    .priority-badge.high { background: #dc3545; color: white; }
    .priority-badge.medium { background: #ffc107; color: #333; }
    .priority-badge.low { background: #28a745; color: white; }
    .summary { font-size: 16px; margin: 16px 0; }
    .details { background: #f8f9fa; padding: 16px; border-radius: 8px; margin: 16px 0; }
    .details dt { font-weight: bold; margin-top: 8px; }
    .details dd { margin-left: 0; margin-bottom: 8px; }
    .suggested { background: #e9ecef; padding: 12px; border-radius: 8px; margin-top: 16px; }
    .suggested-label { font-weight: bold; margin-bottom: 8px; }
    a { color: #0066cc; }
  </style>
</head>
<body>
  <div class="alert ${priorityClass}">
    <h1>${this.escapeHtml(alert.title)}</h1>
    <span class="priority-badge ${alert.priority}">${this.getPriorityLabel(alert.priority)}</span>

    <p class="summary">${this.escapeHtml(alert.summary)}</p>

    <dl class="details">
      <dt>Contact</dt>
      <dd>${this.escapeHtml(alert.details.contactName)}</dd>

      ${alert.details.contactCompany ? `<dt>Company</dt><dd>${this.escapeHtml(alert.details.contactCompany)}</dd>` : ''}
      ${alert.details.contactTitle ? `<dt>Title</dt><dd>${this.escapeHtml(alert.details.contactTitle)}</dd>` : ''}

      <dt>Referral To</dt>
      <dd>${this.escapeHtml(alert.details.memberName)} (${this.escapeHtml(alert.details.memberBusiness)})</dd>

      <dt>Match Score</dt>
      <dd>${Math.round(alert.details.matchScore * 100)}%</dd>

      ${alert.details.linkedInUrl ? `<dt>LinkedIn</dt><dd><a href="${this.escapeHtml(alert.details.linkedInUrl)}">${this.escapeHtml(alert.details.linkedInUrl)}</a></dd>` : ''}
    </dl>

    <div class="suggested">
      <div class="suggested-label">Suggested Approach:</div>
      <p>${this.escapeHtml(alert.details.suggestedLanguage)}</p>
    </div>
  </div>
</body>
</html>`;
  }

  /**
   * Format digest email subject
   */
  private formatDigestSubject(digest: AlertDigest): string {
    const { totalOpportunities, highPriorityCount } = digest.summary;
    const highPriorityText = highPriorityCount > 0 ? ` (${highPriorityCount} high priority)` : '';
    return `Referral Digest: ${totalOpportunities} Opportunities${highPriorityText}`;
  }

  /**
   * Format digest as plain text
   */
  private formatDigestText(digest: AlertDigest): string {
    const lines: string[] = [];
    const { summary } = digest;

    lines.push(`REFERRAL DIGEST`);
    lines.push('='.repeat(15));
    lines.push('');
    lines.push(`Total Opportunities: ${summary.totalOpportunities}`);
    lines.push(`High Priority: ${summary.highPriorityCount}`);
    lines.push('');
    lines.push('By Member:');
    for (const entry of summary.byMember) {
      lines.push(`  - ${entry.memberName}: ${entry.count}`);
    }
    lines.push('');
    lines.push('-'.repeat(50));
    lines.push('');

    for (let i = 0; i < digest.alerts.length; i++) {
      const alert = digest.alerts[i];
      lines.push(`${i + 1}. ${alert.title}`);
      lines.push(`   Priority: ${this.getPriorityLabel(alert.priority)}`);
      lines.push(`   ${alert.summary}`);
      lines.push('');
    }

    return lines.join('\n');
  }

  /**
   * Format digest as HTML
   */
  private formatDigestHtml(digest: AlertDigest): string {
    const { summary } = digest;

    const alertsHtml = digest.alerts
      .map(
        (alert, i) => `
      <tr>
        <td>${i + 1}</td>
        <td>
          <strong>${this.escapeHtml(alert.details.contactName)}</strong>
          ${alert.details.contactCompany ? `<br><small>${this.escapeHtml(alert.details.contactCompany)}</small>` : ''}
        </td>
        <td>${this.escapeHtml(alert.details.memberName)}</td>
        <td><span class="priority-badge ${alert.priority}">${this.getPriorityLabel(alert.priority)}</span></td>
        <td>${Math.round(alert.details.matchScore * 100)}%</td>
      </tr>
    `
      )
      .join('');

    const byMemberHtml = summary.byMember
      .map((entry) => `<li>${this.escapeHtml(entry.memberName)}: ${entry.count}</li>`)
      .join('');

    return `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; }
    .digest { max-width: 800px; margin: 0 auto; padding: 20px; }
    h1 { margin-bottom: 20px; }
    .summary { display: flex; gap: 20px; margin-bottom: 20px; }
    .stat { background: #f8f9fa; padding: 16px; border-radius: 8px; text-align: center; }
    .stat-value { font-size: 24px; font-weight: bold; }
    .stat-label { font-size: 12px; color: #666; }
    table { width: 100%; border-collapse: collapse; margin-top: 20px; }
    th, td { padding: 12px; text-align: left; border-bottom: 1px solid #ddd; }
    th { background: #f8f9fa; }
    .priority-badge { display: inline-block; padding: 4px 8px; border-radius: 4px; font-size: 12px; font-weight: bold; }
    .priority-badge.high { background: #dc3545; color: white; }
    .priority-badge.medium { background: #ffc107; color: #333; }
    .priority-badge.low { background: #28a745; color: white; }
    .by-member { margin: 20px 0; }
    .by-member ul { margin: 0; padding-left: 20px; }
  </style>
</head>
<body>
  <div class="digest">
    <h1>Referral Digest</h1>

    <div class="summary">
      <div class="stat">
        <div class="stat-value">${summary.totalOpportunities}</div>
        <div class="stat-label">Total Opportunities</div>
      </div>
      <div class="stat">
        <div class="stat-value">${summary.highPriorityCount}</div>
        <div class="stat-label">High Priority</div>
      </div>
    </div>

    <div class="by-member">
      <strong>By Member:</strong>
      <ul>${byMemberHtml}</ul>
    </div>

    <table>
      <thead>
        <tr>
          <th>#</th>
          <th>Contact</th>
          <th>For Member</th>
          <th>Priority</th>
          <th>Score</th>
        </tr>
      </thead>
      <tbody>
        ${alertsHtml}
      </tbody>
    </table>
  </div>
</body>
</html>`;
  }

  /**
   * Get human-readable priority label
   */
  private getPriorityLabel(priority: string): string {
    const labels: Record<string, string> = {
      high: 'High Priority',
      medium: 'Medium Priority',
      low: 'Low Priority',
    };
    return labels[priority] ?? priority;
  }

  /**
   * Escape HTML special characters
   */
  private escapeHtml(text: string): string {
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }
}
