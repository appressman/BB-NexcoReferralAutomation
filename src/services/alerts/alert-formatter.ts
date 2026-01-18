/**
 * Alert formatter service
 * Formats referral opportunities into various output formats
 */

import type { TriggerType } from '../../domain/member/types.js';
import type { ReferralOpportunity, AlertFormatOptions, OpportunityPriority } from './types.js';

const DEFAULT_OPTIONS: AlertFormatOptions = {
  includeContactDetails: true,
  includeActionSuggestions: true,
  includeReferralLanguage: false,
  format: 'plain',
};

const SMS_MAX_LENGTH = 160;

/**
 * Formats referral opportunities into various output formats
 */
export class AlertFormatter {
  /**
   * Format opportunity based on options
   */
  format(opportunity: ReferralOpportunity, options?: Partial<AlertFormatOptions>): string {
    const opts = { ...DEFAULT_OPTIONS, ...options };

    switch (opts.format) {
      case 'html':
        return this.formatHtml(opportunity, opts);
      case 'markdown':
        return this.formatMarkdown(opportunity, opts);
      default:
        return this.formatPlainText(opportunity, opts);
    }
  }

  /**
   * Format opportunity as plain text
   */
  formatPlainText(
    opportunity: ReferralOpportunity,
    options?: Partial<AlertFormatOptions>
  ): string {
    const opts = { ...DEFAULT_OPTIONS, ...options };
    const lines: string[] = [];

    lines.push(`REFERRAL OPPORTUNITY: ${opportunity.contactName}`);
    lines.push(`Type: ${this.getTriggerTypeLabel(opportunity.triggerType)}`);
    lines.push(`Priority: ${this.getPriorityLabel(opportunity.priority)}`);
    lines.push('');
    lines.push(`What happened: ${opportunity.triggerDescription}`);

    if (opts.includeActionSuggestions && opportunity.suggestedAction) {
      lines.push('');
      lines.push(`Suggested action: ${opportunity.suggestedAction}`);
    }

    if (opts.includeReferralLanguage && opportunity.referralLanguage) {
      lines.push('');
      lines.push(`How to introduce: ${opportunity.referralLanguage}`);
    }

    if (opts.includeContactDetails && opportunity.metadata?.contactInfo) {
      lines.push('');
      lines.push('Contact Information:');
      const info = opportunity.metadata.contactInfo;
      if (info.company) lines.push(`  Company: ${info.company}`);
      if (info.jobTitle) lines.push(`  Title: ${info.jobTitle}`);
      if (info.email) lines.push(`  Email: ${info.email}`);
      if (info.phone) lines.push(`  Phone: ${info.phone}`);
      if (info.linkedInUrl) lines.push(`  LinkedIn: ${info.linkedInUrl}`);
    }

    let text = lines.join('\n');

    if (opts.maxLength && text.length > opts.maxLength) {
      text = text.substring(0, opts.maxLength - 3) + '...';
    }

    return text;
  }

  /**
   * Format opportunity as HTML
   */
  formatHtml(
    opportunity: ReferralOpportunity,
    options?: Partial<AlertFormatOptions>
  ): string {
    const opts = { ...DEFAULT_OPTIONS, ...options };
    const parts: string[] = [];

    parts.push(`<div class="referral-opportunity priority-${opportunity.priority}">`);
    parts.push(`  <h2>${this.escapeHtml(opportunity.contactName)}</h2>`);
    parts.push(`  <div class="trigger-type">${this.getTriggerTypeLabel(opportunity.triggerType)}</div>`);
    parts.push(`  <div class="priority">${this.getPriorityLabel(opportunity.priority)}</div>`);
    parts.push(`  <p class="description">${this.escapeHtml(opportunity.triggerDescription)}</p>`);

    if (opts.includeActionSuggestions && opportunity.suggestedAction) {
      parts.push(`  <div class="suggested-action">`);
      parts.push(`    <strong>Suggested Action:</strong>`);
      parts.push(`    <p>${this.escapeHtml(opportunity.suggestedAction)}</p>`);
      parts.push(`  </div>`);
    }

    if (opts.includeReferralLanguage && opportunity.referralLanguage) {
      parts.push(`  <div class="referral-language">`);
      parts.push(`    <strong>How to Introduce:</strong>`);
      parts.push(`    <p>${this.escapeHtml(opportunity.referralLanguage)}</p>`);
      parts.push(`  </div>`);
    }

    if (opts.includeContactDetails && opportunity.metadata?.contactInfo) {
      const info = opportunity.metadata.contactInfo;
      parts.push(`  <div class="contact-info">`);
      parts.push(`    <strong>Contact Information:</strong>`);
      parts.push(`    <ul>`);
      if (info.company) parts.push(`      <li>Company: ${this.escapeHtml(info.company)}</li>`);
      if (info.jobTitle) parts.push(`      <li>Title: ${this.escapeHtml(info.jobTitle)}</li>`);
      if (info.email) parts.push(`      <li>Email: <a href="mailto:${this.escapeHtml(info.email)}">${this.escapeHtml(info.email)}</a></li>`);
      if (info.phone) parts.push(`      <li>Phone: ${this.escapeHtml(info.phone)}</li>`);
      if (info.linkedInUrl) parts.push(`      <li>LinkedIn: <a href="${this.escapeHtml(info.linkedInUrl)}">${this.escapeHtml(info.linkedInUrl)}</a></li>`);
      parts.push(`    </ul>`);
      parts.push(`  </div>`);
    }

    parts.push(`</div>`);

    return parts.join('\n');
  }

  /**
   * Format opportunity as Markdown
   */
  formatMarkdown(
    opportunity: ReferralOpportunity,
    options?: Partial<AlertFormatOptions>
  ): string {
    const opts = { ...DEFAULT_OPTIONS, ...options };
    const lines: string[] = [];

    lines.push(`## ${opportunity.contactName}`);
    lines.push('');
    lines.push(`**Type:** ${this.getTriggerTypeLabel(opportunity.triggerType)}`);
    lines.push(`**Priority:** ${this.getPriorityLabel(opportunity.priority)}`);
    lines.push('');
    lines.push(`### What Happened`);
    lines.push(opportunity.triggerDescription);

    if (opts.includeActionSuggestions && opportunity.suggestedAction) {
      lines.push('');
      lines.push(`### Suggested Action`);
      lines.push(opportunity.suggestedAction);
    }

    if (opts.includeReferralLanguage && opportunity.referralLanguage) {
      lines.push('');
      lines.push(`### How to Introduce`);
      lines.push(opportunity.referralLanguage);
    }

    if (opts.includeContactDetails && opportunity.metadata?.contactInfo) {
      const info = opportunity.metadata.contactInfo;
      lines.push('');
      lines.push(`### Contact Information`);
      if (info.company) lines.push(`- **Company:** ${info.company}`);
      if (info.jobTitle) lines.push(`- **Title:** ${info.jobTitle}`);
      if (info.email) lines.push(`- **Email:** [${info.email}](mailto:${info.email})`);
      if (info.phone) lines.push(`- **Phone:** ${info.phone}`);
      if (info.linkedInUrl) lines.push(`- **LinkedIn:** [Profile](${info.linkedInUrl})`);
    }

    return lines.join('\n');
  }

  /**
   * Format email subject line
   */
  formatEmailSubject(opportunity: ReferralOpportunity): string {
    const priorityPrefix = opportunity.priority === 'high' ? '[High Priority] ' : '';
    const triggerLabel = this.getTriggerTypeLabel(opportunity.triggerType);

    return `${priorityPrefix}Referral Opportunity: ${opportunity.contactName} - ${triggerLabel}`;
  }

  /**
   * Format for SMS (max 160 chars)
   */
  formatSmsBody(opportunity: ReferralOpportunity): string {
    const triggerLabel = this.getTriggerTypeLabel(opportunity.triggerType);
    const text = `${opportunity.contactName}: ${triggerLabel}. ${opportunity.triggerDescription}`;

    if (text.length <= SMS_MAX_LENGTH) {
      return text;
    }

    // Truncate description to fit
    const prefix = `${opportunity.contactName}: ${triggerLabel}. `;
    const availableLength = SMS_MAX_LENGTH - prefix.length - 3; // -3 for "..."
    const truncatedDesc = opportunity.triggerDescription.substring(0, availableLength);

    return `${prefix}${truncatedDesc}...`;
  }

  /**
   * Format multiple opportunities as batch
   */
  formatBatch(
    opportunities: ReferralOpportunity[],
    options?: Partial<AlertFormatOptions>
  ): string {
    const opts = { ...DEFAULT_OPTIONS, ...options };
    const lines: string[] = [];

    lines.push(`=== ${opportunities.length} Referral Opportunities ===`);
    lines.push('');

    for (let i = 0; i < opportunities.length; i++) {
      lines.push(`--- Opportunity ${i + 1} ---`);
      lines.push(this.format(opportunities[i], opts));
      lines.push('');
    }

    return lines.join('\n');
  }

  /**
   * Get human-readable priority label
   */
  getPriorityLabel(priority: OpportunityPriority): string {
    const labels: Record<OpportunityPriority, string> = {
      high: 'High Priority',
      medium: 'Medium Priority',
      low: 'Low Priority',
    };
    return labels[priority];
  }

  /**
   * Get human-readable trigger type label
   */
  getTriggerTypeLabel(triggerType: TriggerType): string {
    const labels: Record<TriggerType, string> = {
      job_change: 'Job Change',
      company_milestone: 'Company Milestone',
      life_event: 'Life Event',
      keyword_match: 'Keyword Match',
      age_based: 'Age-Based Trigger',
    };
    return labels[triggerType];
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
