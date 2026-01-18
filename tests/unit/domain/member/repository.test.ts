import { describe, it, expect, beforeEach } from 'vitest';
import { createTestDatabase, type DrizzleDB } from '../../../../src/db/connection.js';
import { runMigrations } from '../../../../src/db/migrate.js';
import { MemberRepository, MemberNotFoundError } from '../../../../src/domain/member/repository.js';
import type { CreateMemberInput } from '../../../../src/domain/member/types.js';

describe('MemberRepository', () => {
  let db: DrizzleDB;
  let repo: MemberRepository;

  const testMember: CreateMemberInput = {
    name: 'John Doe',
    businessName: 'Acme Corp',
    profession: 'Consultant',
    industry: 'Technology',
    linkedInUrl: 'https://linkedin.com/in/johndoe',
    email: 'john@example.com',
  };

  beforeEach(() => {
    db = createTestDatabase();
    runMigrations(db);
    repo = new MemberRepository(db);
  });

  describe('create', () => {
    it('should create a member with generated ID', async () => {
      const member = await repo.create(testMember);

      expect(member.id).toBeDefined();
      expect(member.id.length).toBeGreaterThan(0);
      expect(member.name).toBe('John Doe');
      expect(member.businessName).toBe('Acme Corp');
      expect(member.createdAt).toBeInstanceOf(Date);
      expect(member.updatedAt).toBeInstanceOf(Date);
    });

    it('should create a member with only required fields', async () => {
      const member = await repo.create({
        name: 'Jane Smith',
        businessName: 'Smith LLC',
        profession: 'Attorney',
      });

      expect(member.name).toBe('Jane Smith');
      expect(member.industry).toBeNull();
      expect(member.linkedInUrl).toBeNull();
    });
  });

  describe('findById', () => {
    it('should return member when found', async () => {
      const created = await repo.create(testMember);
      const found = await repo.findById(created.id);

      expect(found).not.toBeNull();
      expect(found!.id).toBe(created.id);
      expect(found!.name).toBe('John Doe');
    });

    it('should return null when not found', async () => {
      const found = await repo.findById('nonexistent-id');
      expect(found).toBeNull();
    });
  });

  describe('findByName', () => {
    it('should return member when found', async () => {
      await repo.create(testMember);
      const found = await repo.findByName('John Doe');

      expect(found).not.toBeNull();
      expect(found!.name).toBe('John Doe');
    });

    it('should return null when not found', async () => {
      const found = await repo.findByName('Unknown Person');
      expect(found).toBeNull();
    });
  });

  describe('findAll', () => {
    it('should return all members ordered by name', async () => {
      await repo.create({ name: 'Zack', businessName: 'Z Corp', profession: 'Developer' });
      await repo.create({ name: 'Alice', businessName: 'A Corp', profession: 'Designer' });
      await repo.create({ name: 'Bob', businessName: 'B Corp', profession: 'Manager' });

      const all = await repo.findAll();

      expect(all.length).toBe(3);
      expect(all[0].name).toBe('Alice');
      expect(all[1].name).toBe('Bob');
      expect(all[2].name).toBe('Zack');
    });

    it('should return empty array when no members', async () => {
      const all = await repo.findAll();
      expect(all).toEqual([]);
    });
  });

  describe('update', () => {
    it('should update specified fields', async () => {
      const created = await repo.create(testMember);
      const updated = await repo.update(created.id, {
        name: 'John Updated',
        industry: 'Finance',
      });

      expect(updated.name).toBe('John Updated');
      expect(updated.industry).toBe('Finance');
      expect(updated.businessName).toBe('Acme Corp'); // Unchanged
      expect(updated.updatedAt).toBeInstanceOf(Date);
    });

    it('should throw MemberNotFoundError for non-existent member', async () => {
      await expect(repo.update('nonexistent', { name: 'Test' })).rejects.toThrow(
        MemberNotFoundError
      );
    });
  });

  describe('delete', () => {
    it('should delete a member', async () => {
      const created = await repo.create(testMember);
      await repo.delete(created.id);

      const found = await repo.findById(created.id);
      expect(found).toBeNull();
    });

    it('should throw MemberNotFoundError for non-existent member', async () => {
      await expect(repo.delete('nonexistent')).rejects.toThrow(MemberNotFoundError);
    });
  });

  describe('setReferralCriteria', () => {
    it('should create referral criteria for member', async () => {
      const member = await repo.create(testMember);
      const criteria = await repo.setReferralCriteria(member.id, {
        keywords: ['finance', 'wealth'],
        businessSizeMin: 1000000,
        businessSizeMax: 15000000,
        referralLanguage: 'I know a financial advisor...',
      });

      expect(criteria.memberId).toBe(member.id);
      expect(criteria.keywords).toEqual(['finance', 'wealth']);
      expect(criteria.businessSizeMin).toBe(1000000);
      expect(criteria.referralLanguage).toBe('I know a financial advisor...');
    });

    it('should update existing referral criteria', async () => {
      const member = await repo.create(testMember);
      await repo.setReferralCriteria(member.id, {
        keywords: ['finance'],
      });

      const updated = await repo.setReferralCriteria(member.id, {
        keywords: ['finance', 'investment'],
        targetDemographics: ['business owners'],
      });

      expect(updated.keywords).toEqual(['finance', 'investment']);
      expect(updated.targetDemographics).toEqual(['business owners']);
    });
  });

  describe('getReferralCriteria', () => {
    it('should return criteria when exists', async () => {
      const member = await repo.create(testMember);
      await repo.setReferralCriteria(member.id, {
        keywords: ['test'],
      });

      const criteria = await repo.getReferralCriteria(member.id);

      expect(criteria).not.toBeNull();
      expect(criteria!.keywords).toEqual(['test']);
    });

    it('should return null when no criteria exists', async () => {
      const member = await repo.create(testMember);
      const criteria = await repo.getReferralCriteria(member.id);

      expect(criteria).toBeNull();
    });
  });

  describe('addTriggerDefinition', () => {
    it('should add a trigger definition', async () => {
      const member = await repo.create(testMember);
      const trigger = await repo.addTriggerDefinition(member.id, {
        triggerType: 'job_change',
        description: 'When someone changes jobs',
        keywords: ['new role', 'new position'],
        priority: 2,
      });

      expect(trigger.memberId).toBe(member.id);
      expect(trigger.triggerType).toBe('job_change');
      expect(trigger.description).toBe('When someone changes jobs');
      expect(trigger.keywords).toEqual(['new role', 'new position']);
      expect(trigger.priority).toBe(2);
      expect(trigger.isActive).toBe(true);
    });

    it('should use default values for optional fields', async () => {
      const member = await repo.create(testMember);
      const trigger = await repo.addTriggerDefinition(member.id, {
        triggerType: 'life_event',
        description: 'Life event trigger',
      });

      expect(trigger.priority).toBe(1);
      expect(trigger.isActive).toBe(true);
      expect(trigger.keywords).toBeNull();
    });
  });

  describe('getTriggerDefinitions', () => {
    it('should return all triggers for a member', async () => {
      const member = await repo.create(testMember);
      await repo.addTriggerDefinition(member.id, {
        triggerType: 'job_change',
        description: 'Job change',
        priority: 2,
      });
      await repo.addTriggerDefinition(member.id, {
        triggerType: 'life_event',
        description: 'Life event',
        priority: 1,
      });

      const triggers = await repo.getTriggerDefinitions(member.id);

      expect(triggers.length).toBe(2);
      // Should be ordered by priority
      expect(triggers[0].triggerType).toBe('life_event');
      expect(triggers[1].triggerType).toBe('job_change');
    });

    it('should return empty array when no triggers', async () => {
      const member = await repo.create(testMember);
      const triggers = await repo.getTriggerDefinitions(member.id);

      expect(triggers).toEqual([]);
    });
  });

  describe('deleteTriggerDefinition', () => {
    it('should delete a trigger definition', async () => {
      const member = await repo.create(testMember);
      const trigger = await repo.addTriggerDefinition(member.id, {
        triggerType: 'job_change',
        description: 'Job change',
      });

      await repo.deleteTriggerDefinition(trigger.id);

      const triggers = await repo.getTriggerDefinitions(member.id);
      expect(triggers.length).toBe(0);
    });
  });

  describe('cascade delete', () => {
    it('should delete criteria when member is deleted', async () => {
      const member = await repo.create(testMember);
      await repo.setReferralCriteria(member.id, { keywords: ['test'] });
      await repo.addTriggerDefinition(member.id, {
        triggerType: 'job_change',
        description: 'Test',
      });

      await repo.delete(member.id);

      // Criteria and triggers should be deleted too
      const criteria = await repo.getReferralCriteria(member.id);
      const triggers = await repo.getTriggerDefinitions(member.id);

      expect(criteria).toBeNull();
      expect(triggers).toEqual([]);
    });
  });
});
