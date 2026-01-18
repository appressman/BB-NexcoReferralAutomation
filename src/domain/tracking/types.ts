/**
 * Referral tracking domain types
 */

import type { Contact } from '../contact/types.js';
import type { Member } from '../member/types.js';
import type { ReferralOpportunity } from '../../services/alerts/types.js';

/**
 * Possible outcomes for a referral
 */
export type ReferralOutcome =
  | 'pending'
  | 'connected'
  | 'meeting_scheduled'
  | 'converted'
  | 'declined'
  | 'no_response';

/**
 * Referral tracking entity
 */
export interface ReferralTracking {
  id: string;
  opportunityId: string | null;
  fromMemberId: string;
  toMemberId: string;
  contactId: string;
  referredAt: number;
  outcome: ReferralOutcome;
  outcomeAt: number | null;
  outcomeNotes: string | null;
  followUpDate: number | null;
  notes: string | null;
  createdAt: number;
  updatedAt: number;
}

/**
 * Input for creating a referral
 */
export interface CreateReferralInput {
  opportunityId?: string;
  toMemberId: string;
  contactId: string;
  notes?: string;
  followUpDate?: number;
}

/**
 * Input for updating a referral outcome
 */
export interface UpdateReferralOutcomeInput {
  outcome: ReferralOutcome;
  outcomeNotes?: string;
}

/**
 * Referral with related entities
 */
export interface ReferralWithDetails extends ReferralTracking {
  contact?: Contact;
  toMember?: Member;
  fromMember?: Member;
  opportunity?: ReferralOpportunity;
}

/**
 * Options for listing referrals
 */
export interface ListReferralsOptions {
  fromMemberId?: string;
  toMemberId?: string;
  contactId?: string;
  outcome?: ReferralOutcome;
  pendingOnly?: boolean;
  since?: number;
  limit?: number;
}

/**
 * Referral statistics for a member
 */
export interface MemberReferralStats {
  memberId: string;
  referralsGiven: number;
  referralsReceived: number;
  conversions: number;
  conversionRate: number;
  pendingFollowUps: number;
}
