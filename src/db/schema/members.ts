/**
 * Member database schema
 */

import { sqliteTable, text, integer, index } from 'drizzle-orm/sqlite-core';

/**
 * Members table - stores chapter member information
 */
export const members = sqliteTable(
  'members',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    businessName: text('business_name').notNull(),
    profession: text('profession').notNull(),
    industry: text('industry'),
    linkedInUrl: text('linkedin_url'),
    website: text('website'),
    email: text('email'),
    phone: text('phone'),
    location: text('location'),
    chapterRole: text('chapter_role'),
    profileUrl: text('profile_url'),
    createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
    updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull(),
  },
  (table) => [index('idx_members_name').on(table.name)]
);

/**
 * Referral criteria table - stores what kind of referrals each member wants
 */
export const referralCriteria = sqliteTable('referral_criteria', {
  id: text('id').primaryKey(),
  memberId: text('member_id')
    .notNull()
    .references(() => members.id, { onDelete: 'cascade' }),
  keywords: text('keywords'), // JSON array stored as string
  businessSizeMin: integer('business_size_min'),
  businessSizeMax: integer('business_size_max'),
  employeeCountMin: integer('employee_count_min'),
  employeeCountMax: integer('employee_count_max'),
  targetDemographics: text('target_demographics'), // JSON array
  referralLanguage: text('referral_language'),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull(),
});

/**
 * Trigger definitions table - defines what events trigger a referral opportunity
 */
export const triggerDefinitions = sqliteTable(
  'trigger_definitions',
  {
    id: text('id').primaryKey(),
    memberId: text('member_id')
      .notNull()
      .references(() => members.id, { onDelete: 'cascade' }),
    triggerType: text('trigger_type').notNull(), // job_change, company_milestone, life_event, keyword_match, age_based
    description: text('description').notNull(),
    keywords: text('keywords'), // JSON array, nullable
    ageMin: integer('age_min'),
    ageMax: integer('age_max'),
    priority: integer('priority').default(1),
    isActive: integer('is_active', { mode: 'boolean' }).default(true),
    createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
    updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull(),
  },
  (table) => [
    index('idx_trigger_definitions_member_id').on(table.memberId),
    index('idx_trigger_definitions_type').on(table.triggerType),
  ]
);

// Type exports for the tables
export type MemberRow = typeof members.$inferSelect;
export type NewMemberRow = typeof members.$inferInsert;
export type ReferralCriteriaRow = typeof referralCriteria.$inferSelect;
export type NewReferralCriteriaRow = typeof referralCriteria.$inferInsert;
export type TriggerDefinitionRow = typeof triggerDefinitions.$inferSelect;
export type NewTriggerDefinitionRow = typeof triggerDefinitions.$inferInsert;
