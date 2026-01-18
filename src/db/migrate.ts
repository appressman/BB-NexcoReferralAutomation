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
}
