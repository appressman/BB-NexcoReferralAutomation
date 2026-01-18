/**
 * CLI entry point
 */

import { Command } from 'commander';
import { createDatabase } from '../db/connection.js';
import { runMigrations } from '../db/migrate.js';
import { MemberRepository } from '../domain/member/repository.js';
import { ContactRepository } from '../domain/contact/repository.js';
import { TrackingRepository } from '../domain/tracking/repository.js';
import { MetricsCalculator } from '../services/reporting/metrics-calculator.js';
import { ReportGenerator } from '../services/reporting/report-generator.js';
import type { Quarter } from '../services/reporting/types.js';

const program = new Command();

program
  .name('nexco-referral')
  .description('NOVA Core Referral Automation CLI')
  .version('0.1.0');

// Report commands
const reportCmd = program.command('report').description('Generate reports');

reportCmd
  .command('quarterly')
  .description('Generate quarterly report')
  .option('-q, --quarter <quarter>', 'Quarter (Q1, Q2, Q3, Q4)', 'Q4')
  .option('-y, --year <year>', 'Year', new Date().getFullYear().toString())
  .option('-f, --format <format>', 'Output format (text, html, json)', 'text')
  .action(async (options) => {
    const db = createDatabase();
    runMigrations(db);

    const quarterNum = parseInt(options.quarter.replace('Q', ''), 10) as 1 | 2 | 3 | 4;
    const year = parseInt(options.year, 10);

    const calculator = new MetricsCalculator({ db });
    const generator = new ReportGenerator(calculator);

    const report = await generator.generateQuarterlyReport(
      { year, quarter: quarterNum },
      { format: options.format }
    );

    console.log(report.content);
  });

reportCmd
  .command('member <memberName>')
  .description('Generate member report')
  .option('-f, --format <format>', 'Output format (text, html, json)', 'text')
  .action(async (memberName, options) => {
    const db = createDatabase();
    runMigrations(db);

    const memberRepo = new MemberRepository(db);
    const members = await memberRepo.findAll();
    const member = members.find((m) =>
      m.name.toLowerCase().includes(memberName.toLowerCase())
    );

    if (!member) {
      console.error(`Member not found: ${memberName}`);
      process.exit(1);
    }

    const calculator = new MetricsCalculator({ db });
    const generator = new ReportGenerator(calculator);

    // Last 90 days
    const period = {
      start: Date.now() - 90 * 24 * 60 * 60 * 1000,
      end: Date.now(),
    };

    const report = await generator.generateMemberReport(member.id, period, {
      format: options.format,
    });

    console.log(report.content);
  });

// Referral commands
const referralCmd = program.command('referral').description('Manage referrals');

referralCmd
  .command('list')
  .description('List referrals')
  .option('--pending', 'Show only pending referrals')
  .option('-l, --limit <limit>', 'Limit results', '20')
  .action(async (options) => {
    const db = createDatabase();
    runMigrations(db);

    const trackingRepo = new TrackingRepository(db);
    const memberRepo = new MemberRepository(db);

    const referrals = await trackingRepo.list({
      pendingOnly: options.pending,
      limit: parseInt(options.limit, 10),
    });

    if (referrals.length === 0) {
      console.log('No referrals found.');
      return;
    }

    console.log(`\nReferrals (${referrals.length}):\n`);

    for (const ref of referrals) {
      const toMember = await memberRepo.findById(ref.toMemberId);
      const fromMember = await memberRepo.findById(ref.fromMemberId);

      console.log(`ID: ${ref.id}`);
      console.log(`  From: ${fromMember?.name ?? 'Unknown'}`);
      console.log(`  To: ${toMember?.name ?? 'Unknown'}`);
      console.log(`  Outcome: ${ref.outcome}`);
      console.log(`  Date: ${new Date(ref.referredAt).toLocaleDateString()}`);
      console.log('');
    }
  });

referralCmd
  .command('add <contactName> <memberName>')
  .description('Record a new referral')
  .option('-n, --notes <notes>', 'Notes for the referral')
  .action(async (contactName, memberName, options) => {
    const db = createDatabase();
    runMigrations(db);

    const memberRepo = new MemberRepository(db);
    const contactRepo = new ContactRepository(db);
    const trackingRepo = new TrackingRepository(db);

    // Find member
    const members = await memberRepo.findAll();
    const toMember = members.find((m) =>
      m.name.toLowerCase().includes(memberName.toLowerCase())
    );

    if (!toMember) {
      console.error(`Member not found: ${memberName}`);
      process.exit(1);
    }

    // Find contact
    const contacts = await contactRepo.search({ query: contactName });
    const contact = contacts[0];

    if (!contact) {
      console.error(`Contact not found: ${contactName}`);
      process.exit(1);
    }

    // Use first member as "from" (system user)
    const fromMember = members[0];

    const referral = await trackingRepo.create(
      {
        toMemberId: toMember.id,
        contactId: contact.id,
        notes: options.notes,
      },
      fromMember.id
    );

    console.log(`Referral created: ${referral.id}`);
    console.log(`  Contact: ${contact.name}`);
    console.log(`  To: ${toMember.name}`);
  });

referralCmd
  .command('update <referralId> <outcome>')
  .description('Update referral outcome')
  .option('-n, --notes <notes>', 'Outcome notes')
  .action(async (referralId, outcome, options) => {
    const db = createDatabase();
    runMigrations(db);

    const trackingRepo = new TrackingRepository(db);

    const validOutcomes = ['pending', 'connected', 'meeting_scheduled', 'converted', 'declined', 'no_response'];
    if (!validOutcomes.includes(outcome)) {
      console.error(`Invalid outcome. Must be one of: ${validOutcomes.join(', ')}`);
      process.exit(1);
    }

    const updated = await trackingRepo.updateOutcome(referralId, {
      outcome: outcome as any,
      outcomeNotes: options.notes,
    });

    if (!updated) {
      console.error(`Referral not found: ${referralId}`);
      process.exit(1);
    }

    console.log(`Referral ${referralId} updated to: ${outcome}`);
  });

// Members command
program
  .command('members')
  .description('List all members')
  .action(async () => {
    const db = createDatabase();
    runMigrations(db);

    const memberRepo = new MemberRepository(db);
    const members = await memberRepo.findAll();

    if (members.length === 0) {
      console.log('No members found.');
      return;
    }

    console.log(`\nMembers (${members.length}):\n`);
    for (const member of members) {
      console.log(`- ${member.name} (${member.businessName})`);
      console.log(`  Profession: ${member.profession}`);
      if (member.email) console.log(`  Email: ${member.email}`);
      console.log('');
    }
  });

// Contacts command
program
  .command('contacts')
  .description('List or search contacts')
  .option('-q, --query <query>', 'Search query')
  .option('-l, --limit <limit>', 'Limit results', '20')
  .action(async (options) => {
    const db = createDatabase();
    runMigrations(db);

    const contactRepo = new ContactRepository(db);

    let contacts;
    if (options.query) {
      contacts = await contactRepo.search({
        query: options.query,
        limit: parseInt(options.limit, 10),
      });
    } else {
      contacts = await contactRepo.findAll({ limit: parseInt(options.limit, 10) });
    }

    if (contacts.length === 0) {
      console.log('No contacts found.');
      return;
    }

    console.log(`\nContacts (${contacts.length}):\n`);
    for (const contact of contacts) {
      console.log(`- ${contact.name}`);
      if (contact.company) console.log(`  Company: ${contact.company}`);
      if (contact.jobTitle) console.log(`  Title: ${contact.jobTitle}`);
      if (contact.email) console.log(`  Email: ${contact.email}`);
      console.log('');
    }
  });

export { program };

// Run CLI if this is the main module
if (import.meta.url === `file://${process.argv[1]}`) {
  program.parse();
}
