/**
 * Alert builder service
 * Creates alerts and digests from referral opportunities
 */

import type {
  Alert,
  AlertType,
  AlertPriority,
  AlertDetails,
  AlertDigest,
  DigestSummary,
  OpportunityWithDetails,
} from './types.js';
import { generateId } from '../../utils/uuid.js';

// Priority thresholds
const HIGH_PRIORITY_THRESHOLD = 0.8;
const MEDIUM_PRIORITY_THRESHOLD = 0.6;

/**
 * Builds alerts from referral opportunities
 */
export class AlertBuilder {
  /**
   * Create an alert from an opportunity
   */
  fromOpportunity(opportunity: OpportunityWithDetails): Alert {
    const priority = this.determinePriority(opportunity.confidence);
    const type = this.determineAlertType(priority);
    const details = this.buildDetails(opportunity);

    return {
      id: generateId(),
      opportunityId: opportunity.id,
      type,
      priority,
      title: this.formatAlertTitle(opportunity),
      summary: this.formatAlertSummary(opportunity),
      details,
      createdAt: Date.now(),
      sentAt: null,
    };
  }

  /**
   * Build a digest from multiple opportunities
   */
  buildDigest(
    opportunities: OpportunityWithDetails[],
    period: { start: number; end: number }
  ): AlertDigest {
    // Build alerts from opportunities
    const alerts = opportunities.map((opp) => this.fromOpportunity(opp));

    // Sort by priority (high first) then by confidence
    alerts.sort((a, b) => {
      const priorityOrder: Record<AlertPriority, number> = {
        high: 0,
        medium: 1,
        low: 2,
      };
      if (priorityOrder[a.priority] !== priorityOrder[b.priority]) {
        return priorityOrder[a.priority] - priorityOrder[b.priority];
      }
      // Both same priority, sort by matchScore descending
      return b.details.matchScore - a.details.matchScore;
    });

    // Calculate summary
    const summary = this.calculateDigestSummary(opportunities, alerts);

    return {
      id: generateId(),
      alerts,
      period,
      summary,
      createdAt: Date.now(),
    };
  }

  /**
   * Format alert title
   */
  formatAlertTitle(opportunity: OpportunityWithDetails): string {
    const contactName = opportunity.contact?.name ?? opportunity.contactName;
    const memberBusiness =
      opportunity.member?.businessName ?? opportunity.memberName;

    return `Referral opportunity: ${contactName} → ${memberBusiness}`;
  }

  /**
   * Format alert summary
   */
  formatAlertSummary(opportunity: OpportunityWithDetails): string {
    const contactName = opportunity.contact?.name ?? opportunity.contactName;
    const triggerDescription = opportunity.triggerDescription;

    // Get trigger type label
    const triggerLabel = this.getTriggerTypeLabel(opportunity.triggerType);

    return `${contactName} - ${triggerLabel}: ${triggerDescription}`;
  }

  /**
   * Determine priority from confidence score
   */
  determinePriority(score: number): AlertPriority {
    if (score >= HIGH_PRIORITY_THRESHOLD) {
      return 'high';
    }
    if (score >= MEDIUM_PRIORITY_THRESHOLD) {
      return 'medium';
    }
    return 'low';
  }

  /**
   * Determine alert type based on priority
   */
  private determineAlertType(priority: AlertPriority): AlertType {
    if (priority === 'high') {
      return 'high_priority';
    }
    return 'new_opportunity';
  }

  /**
   * Build alert details from opportunity
   */
  private buildDetails(opportunity: OpportunityWithDetails): AlertDetails {
    return {
      contactName: opportunity.contact?.name ?? opportunity.contactName,
      contactCompany:
        opportunity.contact?.company ?? opportunity.metadata.contactInfo?.company ?? null,
      contactTitle:
        opportunity.contact?.jobTitle ?? opportunity.metadata.contactInfo?.jobTitle ?? null,
      memberName: opportunity.member?.name ?? opportunity.memberName,
      memberBusiness: opportunity.member?.businessName ?? opportunity.memberName,
      triggerReason: opportunity.triggerDescription,
      matchScore: opportunity.metadata.matchScore,
      suggestedLanguage: opportunity.referralLanguage ?? opportunity.suggestedAction,
      contactUrl: null, // Could be a CRM URL
      linkedInUrl:
        opportunity.contact?.linkedInUrl ??
        opportunity.metadata.contactInfo?.linkedInUrl ??
        null,
    };
  }

  /**
   * Calculate digest summary statistics
   */
  private calculateDigestSummary(
    opportunities: OpportunityWithDetails[],
    alerts: Alert[]
  ): DigestSummary {
    // Count by member
    const memberCounts = new Map<string, number>();
    for (const opp of opportunities) {
      const memberName = opp.member?.name ?? opp.memberName;
      memberCounts.set(memberName, (memberCounts.get(memberName) ?? 0) + 1);
    }

    const byMember = Array.from(memberCounts.entries())
      .map(([memberName, count]) => ({ memberName, count }))
      .sort((a, b) => b.count - a.count);

    // Count high priority
    const highPriorityCount = alerts.filter((a) => a.priority === 'high').length;

    return {
      totalOpportunities: opportunities.length,
      byMember,
      highPriorityCount,
    };
  }

  /**
   * Get human-readable trigger type label
   */
  private getTriggerTypeLabel(triggerType: string): string {
    const labels: Record<string, string> = {
      job_change: 'Job Change',
      company_milestone: 'Company Milestone',
      life_event: 'Life Event',
      keyword_match: 'Keyword Match',
      age_based: 'Age-Based Trigger',
    };
    return labels[triggerType] ?? triggerType;
  }
}
