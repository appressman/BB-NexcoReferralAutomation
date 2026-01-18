/**
 * Reporting service types
 */

import type { OpportunityWithDetails } from '../alerts/types.js';

/**
 * Quarter definition
 */
export interface Quarter {
  year: number;
  quarter: 1 | 2 | 3 | 4;
}

/**
 * Time period
 */
export interface Period {
  start: number;
  end: number;
}

/**
 * Quarterly metrics summary
 */
export interface QuarterlyMetrics {
  period: Period;
  opportunitiesGenerated: number;
  referralsMade: number;
  conversionRate: number;
  memberEngagement: MemberEngagement[];
  topOpportunities: OpportunityWithDetails[];
}

/**
 * Member engagement statistics
 */
export interface MemberEngagement {
  memberId: string;
  memberName: string;
  opportunitiesReceived: number;
  referralsReceived: number;
  referralsGiven: number;
  lastInteractionAt: number | null;
  engagementScore: number;
}

/**
 * Cross-referral matrix
 */
export interface CrossReferralMatrix {
  members: Array<{ id: string; name: string }>;
  matrix: number[][];
}

/**
 * Opportunity funnel statistics
 */
export interface OpportunityFunnel {
  generated: number;
  reviewed: number;
  referred: number;
  converted: number;
  dismissed: number;
}

/**
 * Report output formats
 */
export type ReportFormat = 'text' | 'html' | 'json';

/**
 * Report generation options
 */
export interface ReportOptions {
  format?: ReportFormat;
  includeCharts?: boolean;
  includeDetails?: boolean;
}

/**
 * Generated report
 */
export interface GeneratedReport {
  title: string;
  period: Period;
  generatedAt: number;
  format: ReportFormat;
  content: string;
  metrics: QuarterlyMetrics;
}
