/**
 * Referral tracking schema
 */

import { sqliteTable, text, integer, index } from 'drizzle-orm/sqlite-core';

/**
 * Referral tracking table
 * Records actual referrals made between members
 */
export const referralTracking = sqliteTable(
  'referral_tracking',
  {
    id: text('id').primaryKey(),
    opportunityId: text('opportunity_id'), // nullable - referral might not come from system
    fromMemberId: text('from_member_id').notNull(),
    toMemberId: text('to_member_id').notNull(),
    contactId: text('contact_id').notNull(),
    referredAt: integer('referred_at').notNull(),
    outcome: text('outcome').notNull().$type<
      'pending' | 'connected' | 'meeting_scheduled' | 'converted' | 'declined' | 'no_response'
    >(),
    outcomeAt: integer('outcome_at'),
    outcomeNotes: text('outcome_notes'),
    followUpDate: integer('follow_up_date'),
    notes: text('notes'),
    createdAt: integer('created_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
  },
  (table) => ({
    fromMemberIdIdx: index('referral_tracking_from_member_id_idx').on(table.fromMemberId),
    toMemberIdIdx: index('referral_tracking_to_member_id_idx').on(table.toMemberId),
    contactIdIdx: index('referral_tracking_contact_id_idx').on(table.contactId),
    outcomeIdx: index('referral_tracking_outcome_idx').on(table.outcome),
    referredAtIdx: index('referral_tracking_referred_at_idx').on(table.referredAt),
  })
);

export type ReferralTrackingRow = typeof referralTracking.$inferSelect;
export type ReferralTrackingInsert = typeof referralTracking.$inferInsert;
