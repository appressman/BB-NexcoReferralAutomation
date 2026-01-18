/**
 * Report generator service
 * Generates formatted reports from metrics
 */

import type { MetricsCalculator } from './metrics-calculator.js';
import type {
  Quarter,
  Period,
  QuarterlyMetrics,
  MemberEngagement,
  ReportFormat,
  ReportOptions,
  GeneratedReport,
  CrossReferralMatrix,
} from './types.js';

const DEFAULT_OPTIONS: ReportOptions = {
  format: 'text',
  includeCharts: false,
  includeDetails: true,
};

/**
 * Generates formatted reports
 */
export class ReportGenerator {
  constructor(private metricsCalculator: MetricsCalculator) {}

  /**
   * Generate a quarterly report
   */
  async generateQuarterlyReport(
    quarter: Quarter,
    options?: ReportOptions
  ): Promise<GeneratedReport> {
    const opts = { ...DEFAULT_OPTIONS, ...options };
    const metrics = await this.metricsCalculator.getQuarterlyMetrics(quarter);

    let content: string;
    switch (opts.format) {
      case 'html':
        content = this.formatQuarterlyHtml(quarter, metrics, opts);
        break;
      case 'json':
        content = JSON.stringify({ quarter, metrics }, null, 2);
        break;
      default:
        content = this.formatQuarterlyText(quarter, metrics, opts);
    }

    return {
      title: `Q${quarter.quarter} ${quarter.year} Referral Report`,
      period: metrics.period,
      generatedAt: Date.now(),
      format: opts.format ?? 'text',
      content,
      metrics,
    };
  }

  /**
   * Generate a member report
   */
  async generateMemberReport(
    memberId: string,
    period: Period,
    options?: ReportOptions
  ): Promise<GeneratedReport> {
    const opts = { ...DEFAULT_OPTIONS, ...options };
    const engagement = await this.metricsCalculator.getMemberEngagement(memberId, period);

    // Create a metrics object for the report
    const metrics: QuarterlyMetrics = {
      period,
      opportunitiesGenerated: engagement.opportunitiesReceived,
      referralsMade: engagement.referralsGiven,
      conversionRate: 0,
      memberEngagement: [engagement],
      topOpportunities: [],
    };

    let content: string;
    switch (opts.format) {
      case 'html':
        content = this.formatMemberHtml(engagement, period, opts);
        break;
      case 'json':
        content = JSON.stringify({ engagement, period }, null, 2);
        break;
      default:
        content = this.formatMemberText(engagement, period, opts);
    }

    return {
      title: `Member Report: ${engagement.memberName}`,
      period,
      generatedAt: Date.now(),
      format: opts.format ?? 'text',
      content,
      metrics,
    };
  }

  /**
   * Generate cross-referral matrix report
   */
  async generateMatrixReport(
    period: Period,
    options?: ReportOptions
  ): Promise<GeneratedReport> {
    const opts = { ...DEFAULT_OPTIONS, ...options };
    const matrix = await this.metricsCalculator.getCrossReferralMatrix(period);

    let content: string;
    switch (opts.format) {
      case 'html':
        content = this.formatMatrixHtml(matrix, period, opts);
        break;
      case 'json':
        content = JSON.stringify({ matrix, period }, null, 2);
        break;
      default:
        content = this.formatMatrixText(matrix, period, opts);
    }

    return {
      title: 'Cross-Referral Matrix',
      period,
      generatedAt: Date.now(),
      format: opts.format ?? 'text',
      content,
      metrics: {
        period,
        opportunitiesGenerated: 0,
        referralsMade: matrix.matrix.flat().reduce((a, b) => a + b, 0),
        conversionRate: 0,
        memberEngagement: [],
        topOpportunities: [],
      },
    };
  }

  /**
   * Format quarterly report as text
   */
  private formatQuarterlyText(
    quarter: Quarter,
    metrics: QuarterlyMetrics,
    options: ReportOptions
  ): string {
    const lines: string[] = [];

    lines.push(`QUARTERLY REFERRAL REPORT`);
    lines.push(`Q${quarter.quarter} ${quarter.year}`);
    lines.push('='.repeat(40));
    lines.push('');

    lines.push('SUMMARY');
    lines.push('-'.repeat(20));
    lines.push(`Referrals Made: ${metrics.referralsMade}`);
    lines.push(`Conversion Rate: ${(metrics.conversionRate * 100).toFixed(1)}%`);
    lines.push('');

    if (options.includeDetails && metrics.memberEngagement.length > 0) {
      lines.push('MEMBER ENGAGEMENT');
      lines.push('-'.repeat(20));
      for (const member of metrics.memberEngagement) {
        lines.push(`${member.memberName}`);
        lines.push(`  Referrals Received: ${member.referralsReceived}`);
        lines.push(`  Referrals Given: ${member.referralsGiven}`);
        lines.push(`  Engagement Score: ${(member.engagementScore * 100).toFixed(0)}%`);
        lines.push('');
      }
    }

    return lines.join('\n');
  }

  /**
   * Format quarterly report as HTML
   */
  private formatQuarterlyHtml(
    quarter: Quarter,
    metrics: QuarterlyMetrics,
    options: ReportOptions
  ): string {
    const memberRows = metrics.memberEngagement
      .map(
        (m) => `
        <tr>
          <td>${this.escapeHtml(m.memberName)}</td>
          <td>${m.referralsReceived}</td>
          <td>${m.referralsGiven}</td>
          <td>${(m.engagementScore * 100).toFixed(0)}%</td>
        </tr>
      `
      )
      .join('');

    return `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 800px; margin: 0 auto; padding: 20px; }
    h1, h2 { color: #333; }
    .summary { display: flex; gap: 20px; margin: 20px 0; }
    .stat { background: #f5f5f5; padding: 16px; border-radius: 8px; text-align: center; flex: 1; }
    .stat-value { font-size: 32px; font-weight: bold; color: #333; }
    .stat-label { font-size: 14px; color: #666; }
    table { width: 100%; border-collapse: collapse; margin-top: 20px; }
    th, td { padding: 12px; text-align: left; border-bottom: 1px solid #ddd; }
    th { background: #f5f5f5; }
  </style>
</head>
<body>
  <h1>Quarterly Referral Report</h1>
  <h2>Q${quarter.quarter} ${quarter.year}</h2>

  <div class="summary">
    <div class="stat">
      <div class="stat-value">${metrics.referralsMade}</div>
      <div class="stat-label">Referrals Made</div>
    </div>
    <div class="stat">
      <div class="stat-value">${(metrics.conversionRate * 100).toFixed(1)}%</div>
      <div class="stat-label">Conversion Rate</div>
    </div>
  </div>

  ${
    options.includeDetails
      ? `
  <h2>Member Engagement</h2>
  <table>
    <thead>
      <tr>
        <th>Member</th>
        <th>Received</th>
        <th>Given</th>
        <th>Engagement</th>
      </tr>
    </thead>
    <tbody>
      ${memberRows}
    </tbody>
  </table>
  `
      : ''
  }
</body>
</html>`;
  }

  /**
   * Format member report as text
   */
  private formatMemberText(
    engagement: MemberEngagement,
    period: Period,
    _options: ReportOptions
  ): string {
    const lines: string[] = [];

    lines.push(`MEMBER REPORT: ${engagement.memberName}`);
    lines.push('='.repeat(40));
    lines.push('');
    lines.push(`Period: ${new Date(period.start).toLocaleDateString()} - ${new Date(period.end).toLocaleDateString()}`);
    lines.push('');
    lines.push('STATISTICS');
    lines.push('-'.repeat(20));
    lines.push(`Referrals Received: ${engagement.referralsReceived}`);
    lines.push(`Referrals Given: ${engagement.referralsGiven}`);
    lines.push(`Engagement Score: ${(engagement.engagementScore * 100).toFixed(0)}%`);

    if (engagement.lastInteractionAt) {
      lines.push(`Last Interaction: ${new Date(engagement.lastInteractionAt).toLocaleDateString()}`);
    }

    return lines.join('\n');
  }

  /**
   * Format member report as HTML
   */
  private formatMemberHtml(
    engagement: MemberEngagement,
    period: Period,
    _options: ReportOptions
  ): string {
    return `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; }
    h1 { color: #333; }
    .period { color: #666; margin-bottom: 20px; }
    .stats { display: grid; grid-template-columns: repeat(2, 1fr); gap: 16px; }
    .stat { background: #f5f5f5; padding: 16px; border-radius: 8px; text-align: center; }
    .stat-value { font-size: 24px; font-weight: bold; }
    .stat-label { font-size: 12px; color: #666; }
  </style>
</head>
<body>
  <h1>${this.escapeHtml(engagement.memberName)}</h1>
  <p class="period">${new Date(period.start).toLocaleDateString()} - ${new Date(period.end).toLocaleDateString()}</p>

  <div class="stats">
    <div class="stat">
      <div class="stat-value">${engagement.referralsReceived}</div>
      <div class="stat-label">Referrals Received</div>
    </div>
    <div class="stat">
      <div class="stat-value">${engagement.referralsGiven}</div>
      <div class="stat-label">Referrals Given</div>
    </div>
    <div class="stat">
      <div class="stat-value">${(engagement.engagementScore * 100).toFixed(0)}%</div>
      <div class="stat-label">Engagement Score</div>
    </div>
    <div class="stat">
      <div class="stat-value">${engagement.lastInteractionAt ? new Date(engagement.lastInteractionAt).toLocaleDateString() : 'N/A'}</div>
      <div class="stat-label">Last Interaction</div>
    </div>
  </div>
</body>
</html>`;
  }

  /**
   * Format matrix report as text
   */
  private formatMatrixText(
    matrix: CrossReferralMatrix,
    _period: Period,
    _options: ReportOptions
  ): string {
    const lines: string[] = [];

    lines.push('CROSS-REFERRAL MATRIX');
    lines.push('='.repeat(40));
    lines.push('');
    lines.push('(Rows = From, Columns = To)');
    lines.push('');

    // Header row
    const maxNameLen = Math.max(...matrix.members.map((m) => m.name.length), 10);
    const header = ''.padEnd(maxNameLen) + ' | ' + matrix.members.map((m) => m.name.slice(0, 8).padEnd(8)).join(' | ');
    lines.push(header);
    lines.push('-'.repeat(header.length));

    // Data rows
    for (let i = 0; i < matrix.members.length; i++) {
      const row = matrix.members[i].name.padEnd(maxNameLen) + ' | ' +
        matrix.matrix[i].map((v) => v.toString().padEnd(8)).join(' | ');
      lines.push(row);
    }

    return lines.join('\n');
  }

  /**
   * Format matrix report as HTML
   */
  private formatMatrixHtml(
    matrix: CrossReferralMatrix,
    _period: Period,
    _options: ReportOptions
  ): string {
    const headerCells = matrix.members
      .map((m) => `<th>${this.escapeHtml(m.name)}</th>`)
      .join('');

    const rows = matrix.members
      .map(
        (member, i) => `
        <tr>
          <th>${this.escapeHtml(member.name)}</th>
          ${matrix.matrix[i].map((v) => `<td class="${v > 0 ? 'has-value' : ''}">${v}</td>`).join('')}
        </tr>
      `
      )
      .join('');

    return `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; padding: 20px; }
    h1 { color: #333; }
    table { border-collapse: collapse; }
    th, td { padding: 8px 12px; border: 1px solid #ddd; text-align: center; min-width: 60px; }
    th { background: #f5f5f5; }
    .has-value { background: #e3f2fd; font-weight: bold; }
  </style>
</head>
<body>
  <h1>Cross-Referral Matrix</h1>
  <table>
    <thead>
      <tr>
        <th>From / To</th>
        ${headerCells}
      </tr>
    </thead>
    <tbody>
      ${rows}
    </tbody>
  </table>
</body>
</html>`;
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
