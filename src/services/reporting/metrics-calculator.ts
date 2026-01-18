/**
 * Metrics calculator service
 * Calculates analytics and reporting metrics
 */

import type { DrizzleDB } from '../../db/connection.js';
import { TrackingRepository } from '../../domain/tracking/repository.js';
import { MemberRepository } from '../../domain/member/repository.js';
import type {
  Quarter,
  Period,
  QuarterlyMetrics,
  MemberEngagement,
  CrossReferralMatrix,
  OpportunityFunnel,
} from './types.js';
import type { OpportunityWithDetails } from '../alerts/types.js';

/**
 * Options for MetricsCalculator
 */
export interface MetricsCalculatorOptions {
  db: DrizzleDB;
}

/**
 * Calculates reporting metrics
 */
export class MetricsCalculator {
  private trackingRepo: TrackingRepository;
  private memberRepo: MemberRepository;

  constructor(options: MetricsCalculatorOptions) {
    this.trackingRepo = new TrackingRepository(options.db);
    this.memberRepo = new MemberRepository(options.db);
  }

  /**
   * Get quarterly metrics
   */
  async getQuarterlyMetrics(quarter: Quarter): Promise<QuarterlyMetrics> {
    const period = this.quarterToPeriod(quarter);

    // Get referrals in period
    const referrals = await this.trackingRepo.list({
      since: period.start,
    });

    // Filter to period
    const periodReferrals = referrals.filter(
      (r) => r.referredAt >= period.start && r.referredAt <= period.end
    );

    // Calculate conversion rate
    const conversions = periodReferrals.filter((r) => r.outcome === 'converted').length;
    const conversionRate = periodReferrals.length > 0 ? conversions / periodReferrals.length : 0;

    // Get member engagement
    const memberEngagement = await this.getAllMemberEngagement(period);

    return {
      period,
      opportunitiesGenerated: 0, // Would need opportunity repository
      referralsMade: periodReferrals.length,
      conversionRate,
      memberEngagement,
      topOpportunities: [], // Would need opportunity repository
    };
  }

  /**
   * Get engagement metrics for a single member
   */
  async getMemberEngagement(memberId: string, period: Period): Promise<MemberEngagement> {
    const member = await this.memberRepo.findById(memberId);
    if (!member) {
      throw new Error(`Member not found: ${memberId}`);
    }

    const stats = await this.trackingRepo.getMemberStats(memberId, period.start);

    // Get referrals to find last interaction
    const referrals = await this.trackingRepo.list({ toMemberId: memberId, since: period.start });
    const lastInteractionAt =
      referrals.length > 0
        ? Math.max(...referrals.map((r) => r.referredAt))
        : null;

    // Calculate engagement score
    const engagementScore = this.calculateEngagementScore({
      referralsReceived: stats.referralsReceived,
      referralsGiven: stats.referralsGiven,
      conversionRate: stats.conversionRate,
    });

    return {
      memberId,
      memberName: member.name,
      opportunitiesReceived: 0, // Would need opportunity repository
      referralsReceived: stats.referralsReceived,
      referralsGiven: stats.referralsGiven,
      lastInteractionAt,
      engagementScore,
    };
  }

  /**
   * Get engagement for all members
   */
  async getAllMemberEngagement(period: Period): Promise<MemberEngagement[]> {
    const members = await this.memberRepo.findAll();
    const engagements: MemberEngagement[] = [];

    for (const member of members) {
      try {
        const engagement = await this.getMemberEngagement(member.id, period);
        engagements.push(engagement);
      } catch {
        // Skip members with errors
      }
    }

    // Sort by engagement score
    return engagements.sort((a, b) => b.engagementScore - a.engagementScore);
  }

  /**
   * Build cross-referral matrix
   */
  async getCrossReferralMatrix(period: Period): Promise<CrossReferralMatrix> {
    const members = await this.memberRepo.findAll();
    const memberList = members.map((m) => ({ id: m.id, name: m.name }));

    // Create member index map
    const memberIndex = new Map<string, number>();
    memberList.forEach((m, i) => memberIndex.set(m.id, i));

    // Initialize matrix
    const matrix: number[][] = Array(members.length)
      .fill(null)
      .map(() => Array(members.length).fill(0));

    // Get all referrals in period
    const referrals = await this.trackingRepo.list({ since: period.start });
    const periodReferrals = referrals.filter(
      (r) => r.referredAt >= period.start && r.referredAt <= period.end
    );

    // Populate matrix
    for (const referral of periodReferrals) {
      const fromIdx = memberIndex.get(referral.fromMemberId);
      const toIdx = memberIndex.get(referral.toMemberId);
      if (fromIdx !== undefined && toIdx !== undefined) {
        matrix[fromIdx][toIdx]++;
      }
    }

    return {
      members: memberList,
      matrix,
    };
  }

  /**
   * Get opportunity funnel metrics
   */
  async getOpportunityFunnel(period: Period): Promise<OpportunityFunnel> {
    // Get all referrals in period (as proxy for opportunities that became referrals)
    const referrals = await this.trackingRepo.list({ since: period.start });
    const periodReferrals = referrals.filter(
      (r) => r.referredAt >= period.start && r.referredAt <= period.end
    );

    const converted = periodReferrals.filter((r) => r.outcome === 'converted').length;
    const dismissed = periodReferrals.filter(
      (r) => r.outcome === 'declined' || r.outcome === 'no_response'
    ).length;

    return {
      generated: 0, // Would need opportunity repository
      reviewed: 0, // Would need opportunity repository
      referred: periodReferrals.length,
      converted,
      dismissed,
    };
  }

  /**
   * Convert quarter to period timestamps
   */
  quarterToPeriod(quarter: Quarter): Period {
    const quarterStartMonths = [0, 3, 6, 9];
    const startMonth = quarterStartMonths[quarter.quarter - 1];

    const start = new Date(quarter.year, startMonth, 1).getTime();
    const end = new Date(quarter.year, startMonth + 3, 0, 23, 59, 59, 999).getTime();

    return { start, end };
  }

  /**
   * Calculate engagement score
   */
  private calculateEngagementScore(params: {
    referralsReceived: number;
    referralsGiven: number;
    conversionRate: number;
  }): number {
    // Weighted score: given referrals count more
    const givenWeight = 0.4;
    const receivedWeight = 0.3;
    const conversionWeight = 0.3;

    // Normalize values (assume max ~10 referrals for full score)
    const givenNormalized = Math.min(params.referralsGiven / 10, 1);
    const receivedNormalized = Math.min(params.referralsReceived / 10, 1);

    const score =
      givenNormalized * givenWeight +
      receivedNormalized * receivedWeight +
      params.conversionRate * conversionWeight;

    return Math.round(score * 100) / 100;
  }
}
