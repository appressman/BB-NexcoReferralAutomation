#!/usr/bin/env npx tsx
/**
 * Database seed script for NOVA Core chapter members
 */

import { createDatabase, type DrizzleDB } from '../src/db/connection.js';
import { runMigrations } from '../src/db/migrate.js';
import { MemberRepository } from '../src/domain/member/repository.js';
import { NOVA_CORE_MEMBERS } from '../src/db/seeds/nova-core-members.js';
import { MEMBER_REFERRAL_CRITERIA } from '../src/db/seeds/nova-core-criteria.js';
import { MEMBER_TRIGGERS } from '../src/db/seeds/nova-core-triggers.js';

interface SeedOptions {
  clearExisting?: boolean;
}

interface SeedResult {
  membersCreated: number;
  criteriaCreated: number;
  triggersCreated: number;
}

/**
 * Seed NOVA Core members with their referral criteria and triggers
 */
export async function seedMembers(db: DrizzleDB, options: SeedOptions = {}): Promise<SeedResult> {
  const repository = new MemberRepository(db);
  const result: SeedResult = {
    membersCreated: 0,
    criteriaCreated: 0,
    triggersCreated: 0,
  };

  // Clear existing data if requested
  if (options.clearExisting) {
    console.log('Clearing existing members...');
    const existingMembers = await repository.findAll();
    for (const member of existingMembers) {
      await repository.delete(member.id);
    }
    console.log(`Cleared ${existingMembers.length} existing members`);
  }

  console.log(`Seeding ${NOVA_CORE_MEMBERS.length} NOVA Core members...`);

  for (const memberData of NOVA_CORE_MEMBERS) {
    console.log(`  Creating member: ${memberData.name}`);

    // Create the member
    const member = await repository.create(memberData);
    result.membersCreated++;

    // Add referral criteria
    const criteria = MEMBER_REFERRAL_CRITERIA[memberData.name];
    if (criteria) {
      await repository.setReferralCriteria(member.id, criteria);
      result.criteriaCreated++;
      console.log(`    Added referral criteria`);
    }

    // Add triggers
    const triggers = MEMBER_TRIGGERS[memberData.name];
    if (triggers && triggers.length > 0) {
      for (const trigger of triggers) {
        await repository.addTriggerDefinition(member.id, trigger);
        result.triggersCreated++;
      }
      console.log(`    Added ${triggers.length} triggers`);
    }
  }

  return result;
}

/**
 * Main entry point
 */
async function main(): Promise<void> {
  console.log('=== NOVA Core Member Seed Script ===\n');

  // Parse command line args
  const clearExisting = process.argv.includes('--clear');

  if (clearExisting) {
    console.log('Running with --clear flag: will remove existing members first\n');
  }

  // Create database connection
  console.log('Connecting to database...');
  const db = createDatabase();

  // Run migrations
  console.log('Running migrations...');
  runMigrations(db);

  // Seed members
  console.log('\nStarting seed process...\n');
  const result = await seedMembers(db, { clearExisting });

  // Log completion stats
  console.log('\n=== Seed Complete ===');
  console.log(`Members created: ${result.membersCreated}`);
  console.log(`Referral criteria created: ${result.criteriaCreated}`);
  console.log(`Triggers created: ${result.triggersCreated}`);

  // Verify the data
  const verifyRepository = new MemberRepository(db);
  const allMembers = await verifyRepository.findAll();
  console.log(`\nVerification: ${allMembers.length} total members in database`);

  process.exit(0);
}

// Only run main when executed directly, not when imported for testing
const isMainModule = process.argv[1]?.includes('seed.ts') || process.argv[1]?.includes('seed');
if (isMainModule) {
  main().catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  });
}
