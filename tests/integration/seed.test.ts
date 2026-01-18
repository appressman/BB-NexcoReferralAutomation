import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import Database from 'better-sqlite3';
import { createTestDatabase, type DrizzleDB } from '../../src/db/connection.js';
import { runMigrations } from '../../src/db/migrate.js';
import { MemberRepository } from '../../src/domain/member/repository.js';
import { seedMembers } from '../../scripts/seed.js';
import { NOVA_CORE_MEMBERS } from '../../src/db/seeds/nova-core-members.js';
import { MEMBER_REFERRAL_CRITERIA } from '../../src/db/seeds/nova-core-criteria.js';
import { MEMBER_TRIGGERS } from '../../src/db/seeds/nova-core-triggers.js';

describe('NOVA Core Seed Script', () => {
  let db: DrizzleDB;
  let repository: MemberRepository;

  beforeAll(async () => {
    db = createTestDatabase();
    runMigrations(db);
    repository = new MemberRepository(db);

    // Run the seed
    await seedMembers(db, { clearExisting: false });
  });

  afterAll(() => {
    const sqliteDb = (db as unknown as { $client: Database.Database }).$client;
    if (sqliteDb && typeof sqliteDb.close === 'function') {
      sqliteDb.close();
    }
  });

  describe('member seeding', () => {
    it('should populate all 15 members', async () => {
      const members = await repository.findAll();
      expect(members).toHaveLength(15);
    });

    it('should include all expected members by name', async () => {
      const members = await repository.findAll();
      const names = members.map((m) => m.name);

      for (const memberData of NOVA_CORE_MEMBERS) {
        expect(names).toContain(memberData.name);
      }
    });

    it('should set correct business names', async () => {
      const albertWu = (await repository.findAll({ limit: 100 })).find(
        (m) => m.name === 'Albert Wu'
      );
      expect(albertWu).toBeDefined();
      expect(albertWu!.businessName).toBe('Raymond James - Freedom Street Partners');

      const bettinaLawton = (await repository.findAll({ limit: 100 })).find(
        (m) => m.name === 'Bettina Lawton'
      );
      expect(bettinaLawton).toBeDefined();
      expect(bettinaLawton!.businessName).toBe('Lawton Legacy Planning, PLLC');
    });

    it('should set chapter roles for leadership', async () => {
      const members = await repository.findAll();

      const president = members.find((m) => m.chapterRole === 'President');
      expect(president).toBeDefined();
      expect(president!.name).toBe('Evelyn Grieve');

      const vicePresident = members.find((m) => m.chapterRole === 'Vice President');
      expect(vicePresident).toBeDefined();
      expect(vicePresident!.name).toBe('Daniel Lyon');
    });

    it('should include LinkedIn URLs where available', async () => {
      const members = await repository.findAll();
      const membersWithLinkedIn = members.filter((m) => m.linkedInUrl !== null);

      // Most members have LinkedIn URLs
      expect(membersWithLinkedIn.length).toBeGreaterThan(10);

      // Verify specific URLs
      const albert = members.find((m) => m.name === 'Albert Wu');
      expect(albert!.linkedInUrl).toBe('https://www.linkedin.com/in/albertwucfpchfc/');
    });
  });

  describe('referral criteria seeding', () => {
    it('should create referral criteria for each member', async () => {
      const members = await repository.findAll();

      for (const member of members) {
        const criteria = await repository.getReferralCriteria(member.id);
        expect(criteria).not.toBeNull();
      }
    });

    it('should set correct keywords for Albert Wu', async () => {
      const members = await repository.findAll();
      const albert = members.find((m) => m.name === 'Albert Wu');
      const criteria = await repository.getReferralCriteria(albert!.id);

      expect(criteria).not.toBeNull();
      expect(criteria!.keywords).toContain('wealth management');
      expect(criteria!.keywords).toContain('succession planning');
    });

    it('should set business size ranges where applicable', async () => {
      const members = await repository.findAll();
      const albert = members.find((m) => m.name === 'Albert Wu');
      const criteria = await repository.getReferralCriteria(albert!.id);

      expect(criteria).not.toBeNull();
      expect(criteria!.businessSizeMin).toBe(1000000);
      expect(criteria!.businessSizeMax).toBe(15000000);
    });

    it('should set employee count ranges where applicable', async () => {
      const members = await repository.findAll();
      const daniel = members.find((m) => m.name === 'Daniel Lyon');
      const criteria = await repository.getReferralCriteria(daniel!.id);

      expect(criteria).not.toBeNull();
      expect(criteria!.employeeCountMin).toBe(20);
      expect(criteria!.employeeCountMax).toBe(49);
    });

    it('should include referral language', async () => {
      const members = await repository.findAll();
      const bettina = members.find((m) => m.name === 'Bettina Lawton');
      const criteria = await repository.getReferralCriteria(bettina!.id);

      expect(criteria).not.toBeNull();
      expect(criteria!.referralLanguage).toContain('estate documents');
    });
  });

  describe('trigger definitions seeding', () => {
    it('should create at least one trigger for each member', async () => {
      const members = await repository.findAll();

      for (const member of members) {
        const triggers = await repository.getTriggerDefinitions(member.id);
        expect(triggers.length).toBeGreaterThan(0);
      }
    });

    it('should create correct trigger types', async () => {
      const members = await repository.findAll();
      const albert = members.find((m) => m.name === 'Albert Wu');
      const triggers = await repository.getTriggerDefinitions(albert!.id);

      const triggerTypes = triggers.map((t) => t.triggerType);
      expect(triggerTypes).toContain('job_change');
      expect(triggerTypes).toContain('company_milestone');
      expect(triggerTypes).toContain('life_event');
    });

    it('should include keywords in triggers', async () => {
      const members = await repository.findAll();
      const bettina = members.find((m) => m.name === 'Bettina Lawton');
      const triggers = await repository.getTriggerDefinitions(bettina!.id);

      const lifeEventTrigger = triggers.find(
        (t) => t.triggerType === 'life_event' && t.keywords?.includes('new baby')
      );
      expect(lifeEventTrigger).toBeDefined();
    });

    it('should set age ranges on applicable triggers', async () => {
      const members = await repository.findAll();
      const pauly = members.find((m) => m.name === 'Paul "Pauly Dee" Diaz');
      const triggers = await repository.getTriggerDefinitions(pauly!.id);

      const medicareEligibilityTrigger = triggers.find(
        (t) => t.description?.includes('Turning 65')
      );
      expect(medicareEligibilityTrigger).toBeDefined();
      expect(medicareEligibilityTrigger!.ageMin).toBe(64);
      expect(medicareEligibilityTrigger!.ageMax).toBe(66);
    });

    it('should set priorities on triggers', async () => {
      const members = await repository.findAll();
      const albert = members.find((m) => m.name === 'Albert Wu');
      const triggers = await repository.getTriggerDefinitions(albert!.id);

      // Should have triggers with different priorities
      const priorities = triggers.map((t) => t.priority);
      expect(priorities).toContain(1);
      expect(priorities.some((p) => p > 1)).toBe(true);
    });

    it('should set all triggers as active by default', async () => {
      const members = await repository.findAll();
      const suzanne = members.find((m) => m.name === 'Suzanne Parisi');
      const triggers = await repository.getTriggerDefinitions(suzanne!.id);

      expect(triggers.every((t) => t.isActive)).toBe(true);
    });
  });

  describe('data integrity', () => {
    it('should have criteria for all members in MEMBER_REFERRAL_CRITERIA', () => {
      for (const memberData of NOVA_CORE_MEMBERS) {
        expect(MEMBER_REFERRAL_CRITERIA[memberData.name]).toBeDefined();
      }
    });

    it('should have triggers for all members in MEMBER_TRIGGERS', () => {
      for (const memberData of NOVA_CORE_MEMBERS) {
        expect(MEMBER_TRIGGERS[memberData.name]).toBeDefined();
        expect(MEMBER_TRIGGERS[memberData.name].length).toBeGreaterThan(0);
      }
    });

    it('should have valid trigger types', async () => {
      const validTypes = ['job_change', 'life_event', 'keyword_match', 'company_milestone', 'custom'];
      const members = await repository.findAll();

      for (const member of members) {
        const triggers = await repository.getTriggerDefinitions(member.id);
        for (const trigger of triggers) {
          expect(validTypes).toContain(trigger.triggerType);
        }
      }
    });
  });
});
