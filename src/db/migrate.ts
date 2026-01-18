/**
 * Database migration utilities
 */

import { sql } from 'drizzle-orm';
import type { DrizzleDB } from './connection.js';

/**
 * Run migrations to create all tables
 */
export function runMigrations(db: DrizzleDB): void {
  // Create members table
  db.run(sql`
    CREATE TABLE IF NOT EXISTS members (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      business_name TEXT NOT NULL,
      profession TEXT NOT NULL,
      industry TEXT,
      linkedin_url TEXT,
      website TEXT,
      email TEXT,
      phone TEXT,
      location TEXT,
      chapter_role TEXT,
      profile_url TEXT,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    )
  `);

  db.run(sql`CREATE INDEX IF NOT EXISTS idx_members_name ON members(name)`);

  // Create referral_criteria table
  db.run(sql`
    CREATE TABLE IF NOT EXISTS referral_criteria (
      id TEXT PRIMARY KEY,
      member_id TEXT NOT NULL REFERENCES members(id) ON DELETE CASCADE,
      keywords TEXT,
      business_size_min INTEGER,
      business_size_max INTEGER,
      employee_count_min INTEGER,
      employee_count_max INTEGER,
      target_demographics TEXT,
      referral_language TEXT,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    )
  `);

  // Create trigger_definitions table
  db.run(sql`
    CREATE TABLE IF NOT EXISTS trigger_definitions (
      id TEXT PRIMARY KEY,
      member_id TEXT NOT NULL REFERENCES members(id) ON DELETE CASCADE,
      trigger_type TEXT NOT NULL,
      description TEXT NOT NULL,
      keywords TEXT,
      age_min INTEGER,
      age_max INTEGER,
      priority INTEGER DEFAULT 1,
      is_active INTEGER DEFAULT 1,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    )
  `);

  db.run(sql`CREATE INDEX IF NOT EXISTS idx_trigger_definitions_member_id ON trigger_definitions(member_id)`);
  db.run(sql`CREATE INDEX IF NOT EXISTS idx_trigger_definitions_type ON trigger_definitions(trigger_type)`);

  // Create contacts table
  db.run(sql`
    CREATE TABLE IF NOT EXISTS contacts (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      first_name TEXT,
      last_name TEXT,
      email TEXT,
      phone TEXT,
      company TEXT,
      job_title TEXT,
      linkedin_id TEXT,
      linkedin_url TEXT,
      estimated_birth_year INTEGER,
      location TEXT,
      source TEXT NOT NULL,
      source_id TEXT,
      metadata TEXT,
      last_interaction_at INTEGER,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    )
  `);

  db.run(sql`CREATE UNIQUE INDEX IF NOT EXISTS idx_contacts_linkedin_id ON contacts(linkedin_id) WHERE linkedin_id IS NOT NULL`);
  db.run(sql`CREATE INDEX IF NOT EXISTS idx_contacts_name ON contacts(name)`);
  db.run(sql`CREATE INDEX IF NOT EXISTS idx_contacts_email ON contacts(email) WHERE email IS NOT NULL`);
  db.run(sql`CREATE INDEX IF NOT EXISTS idx_contacts_source ON contacts(source)`);

  // Create contact_events table
  db.run(sql`
    CREATE TABLE IF NOT EXISTS contact_events (
      id TEXT PRIMARY KEY,
      contact_id TEXT NOT NULL REFERENCES contacts(id) ON DELETE CASCADE,
      event_type TEXT NOT NULL,
      event_date INTEGER NOT NULL,
      title TEXT,
      description TEXT,
      raw_data TEXT,
      source TEXT,
      detected_at INTEGER NOT NULL,
      created_at INTEGER NOT NULL
    )
  `);

  db.run(sql`CREATE INDEX IF NOT EXISTS idx_contact_events_contact_id ON contact_events(contact_id)`);
  db.run(sql`CREATE INDEX IF NOT EXISTS idx_contact_events_type ON contact_events(event_type)`);
  db.run(sql`CREATE INDEX IF NOT EXISTS idx_contact_events_detected_at ON contact_events(detected_at)`);

  // Create referral_tracking table
  db.run(sql`
    CREATE TABLE IF NOT EXISTS referral_tracking (
      id TEXT PRIMARY KEY,
      opportunity_id TEXT,
      from_member_id TEXT NOT NULL,
      to_member_id TEXT NOT NULL,
      contact_id TEXT NOT NULL,
      referred_at INTEGER NOT NULL,
      outcome TEXT NOT NULL,
      outcome_at INTEGER,
      outcome_notes TEXT,
      follow_up_date INTEGER,
      notes TEXT,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    )
  `);

  db.run(sql`CREATE INDEX IF NOT EXISTS idx_referral_tracking_from_member_id ON referral_tracking(from_member_id)`);
  db.run(sql`CREATE INDEX IF NOT EXISTS idx_referral_tracking_to_member_id ON referral_tracking(to_member_id)`);
  db.run(sql`CREATE INDEX IF NOT EXISTS idx_referral_tracking_contact_id ON referral_tracking(contact_id)`);
  db.run(sql`CREATE INDEX IF NOT EXISTS idx_referral_tracking_outcome ON referral_tracking(outcome)`);
  db.run(sql`CREATE INDEX IF NOT EXISTS idx_referral_tracking_referred_at ON referral_tracking(referred_at)`);
}
