/**
 * Referral tracking repository
 */

import { eq, and, gte, desc } from 'drizzle-orm';
import type { DrizzleDB } from '../../db/connection.js';
import { referralTracking } from '../../db/schema/tracking.js';
import { generateId } from '../../utils/uuid.js';
import type {
  ReferralTracking,
  ReferralOutcome,
  CreateReferralInput,
  UpdateReferralOutcomeInput,
  ListReferralsOptions,
  MemberReferralStats,
} from './types.js';

/**
 * Repository for referral tracking operations
 */
export class TrackingRepository {
  constructor(private db: DrizzleDB) {}

  /**
   * Create a new referral tracking record
   */
  async create(input: CreateReferralInput, fromMemberId: string): Promise<ReferralTracking> {
    const now = Date.now();
    const id = generateId();

    const row = {
      id,
      opportunityId: input.opportunityId ?? null,
      fromMemberId,
      toMemberId: input.toMemberId,
      contactId: input.contactId,
      referredAt: now,
      outcome: 'pending' as ReferralOutcome,
      outcomeAt: null,
      outcomeNotes: null,
      followUpDate: input.followUpDate ?? null,
      notes: input.notes ?? null,
      createdAt: now,
      updatedAt: now,
    };

    this.db.insert(referralTracking).values(row).run();

    return row;
  }

  /**
   * Find a referral by ID
   */
  async findById(id: string): Promise<ReferralTracking | null> {
    const result = this.db
      .select()
      .from(referralTracking)
      .where(eq(referralTracking.id, id))
      .get();

    return result ?? null;
  }

  /**
   * Update a referral's outcome
   */
  async updateOutcome(id: string, input: UpdateReferralOutcomeInput): Promise<ReferralTracking | null> {
    const now = Date.now();

    this.db
      .update(referralTracking)
      .set({
        outcome: input.outcome,
        outcomeAt: now,
        outcomeNotes: input.outcomeNotes ?? null,
        updatedAt: now,
      })
      .where(eq(referralTracking.id, id))
      .run();

    return this.findById(id);
  }

  /**
   * Set follow-up date for a referral
   */
  async setFollowUpDate(id: string, followUpDate: number | null): Promise<ReferralTracking | null> {
    const now = Date.now();

    this.db
      .update(referralTracking)
      .set({
        followUpDate,
        updatedAt: now,
      })
      .where(eq(referralTracking.id, id))
      .run();

    return this.findById(id);
  }

  /**
   * List referrals with optional filters
   */
  async list(options?: ListReferralsOptions): Promise<ReferralTracking[]> {
    const conditions = [];

    if (options?.fromMemberId) {
      conditions.push(eq(referralTracking.fromMemberId, options.fromMemberId));
    }

    if (options?.toMemberId) {
      conditions.push(eq(referralTracking.toMemberId, options.toMemberId));
    }

    if (options?.contactId) {
      conditions.push(eq(referralTracking.contactId, options.contactId));
    }

    if (options?.outcome) {
      conditions.push(eq(referralTracking.outcome, options.outcome));
    }

    if (options?.pendingOnly) {
      conditions.push(eq(referralTracking.outcome, 'pending'));
    }

    if (options?.since) {
      conditions.push(gte(referralTracking.referredAt, options.since));
    }

    let query = this.db
      .select()
      .from(referralTracking)
      .orderBy(desc(referralTracking.referredAt));

    if (conditions.length > 0) {
      query = query.where(and(...conditions)) as typeof query;
    }

    if (options?.limit) {
      query = query.limit(options.limit) as typeof query;
    }

    return query.all();
  }

  /**
   * Get referrals by member (given to them)
   */
  async findByMember(memberId: string): Promise<ReferralTracking[]> {
    return this.list({ toMemberId: memberId });
  }

  /**
   * Get referrals given by a member
   */
  async findGivenByMember(memberId: string): Promise<ReferralTracking[]> {
    return this.list({ fromMemberId: memberId });
  }

  /**
   * Get referrals for a contact
   */
  async findByContact(contactId: string): Promise<ReferralTracking[]> {
    return this.list({ contactId });
  }

  /**
   * Get pending referrals for follow-up
   */
  async getPendingFollowUps(memberId?: string): Promise<ReferralTracking[]> {
    const conditions = [eq(referralTracking.outcome, 'pending')];

    if (memberId) {
      conditions.push(eq(referralTracking.toMemberId, memberId));
    }

    return this.db
      .select()
      .from(referralTracking)
      .where(and(...conditions))
      .orderBy(referralTracking.followUpDate)
      .all();
  }

  /**
   * Get referral statistics for a member
   */
  async getMemberStats(memberId: string, since?: number): Promise<MemberReferralStats> {
    // Get referrals given
    const givenConditions = [eq(referralTracking.fromMemberId, memberId)];
    if (since) {
      givenConditions.push(gte(referralTracking.referredAt, since));
    }

    const given = this.db
      .select()
      .from(referralTracking)
      .where(and(...givenConditions))
      .all();

    // Get referrals received
    const receivedConditions = [eq(referralTracking.toMemberId, memberId)];
    if (since) {
      receivedConditions.push(gte(referralTracking.referredAt, since));
    }

    const received = this.db
      .select()
      .from(referralTracking)
      .where(and(...receivedConditions))
      .all();

    // Calculate stats
    const conversions = received.filter((r) => r.outcome === 'converted').length;
    const conversionRate = received.length > 0 ? conversions / received.length : 0;
    const pendingFollowUps = received.filter((r) => r.outcome === 'pending').length;

    return {
      memberId,
      referralsGiven: given.length,
      referralsReceived: received.length,
      conversions,
      conversionRate,
      pendingFollowUps,
    };
  }

  /**
   * Count referrals in a period
   */
  async countInPeriod(start: number, end: number): Promise<number> {
    const results = this.db
      .select()
      .from(referralTracking)
      .where(
        and(
          gte(referralTracking.referredAt, start),
          gte(end, referralTracking.referredAt)
        )
      )
      .all();

    return results.length;
  }

  /**
   * Delete a referral
   */
  async delete(id: string): Promise<boolean> {
    const result = this.db
      .delete(referralTracking)
      .where(eq(referralTracking.id, id))
      .run();

    return result.changes > 0;
  }
}
