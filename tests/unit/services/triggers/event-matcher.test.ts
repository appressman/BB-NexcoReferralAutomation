import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { EventMatcher } from '../../../../src/services/triggers/event-matcher.js';
import { createTestDatabase, type DrizzleDB } from '../../../../src/db/connection.js';
import { runMigrations } from '../../../../src/db/migrate.js';
import { MemberRepository } from '../../../../src/domain/member/repository.js';
import type { TriggerDefinition, TriggerType } from '../../../../src/domain/member/types.js';
import type { DetectedTrigger, MatchedTriggerDefinition } from '../../../../src/services/triggers/types.js';
import Database from 'better-sqlite3';

describe('EventMatcher', () => {
  let db: DrizzleDB;
  let matcher: EventMatcher;
  let memberRepo: MemberRepository;

  beforeEach(async () => {
    db = createTestDatabase();
    runMigrations(db);
    matcher = new EventMatcher(db);
    memberRepo = new MemberRepository(db);

    // Create test members with trigger definitions
    await memberRepo.create({
      name: 'Sarah Smith',
      businessName: 'Smith Insurance',
      profession: 'Insurance Broker',
      industry: 'Insurance',
    });

    await memberRepo.create({
      name: 'Tom Johnson',
      businessName: 'Johnson Financial',
      profession: 'Financial Advisor',
      industry: 'Finance',
    });
  });

  afterEach(() => {
    const sqliteDb = (db as unknown as { $client: Database.Database }).$client;
    if (sqliteDb && typeof sqliteDb.close === 'function') {
      sqliteDb.close();
    }
  });

  describe('matchTrigger', () => {
    it('should match job_change trigger to member definitions', async () => {
      // Get the first member and add a job_change trigger
      const members = await memberRepo.findAll();
      await memberRepo.addTriggerDefinition(members[0].id, {
        triggerType: 'job_change',
        description: 'New executives at companies',
        keywords: ['executive', 'director', 'vp'],
        priority: 1,
      });

      const trigger: DetectedTrigger = {
        id: 'trigger-1',
        contactId: 'contact-1',
        contactName: 'John Doe',
        triggerType: 'job_change',
        description: 'Started new job as VP of Sales',
        confidence: 0.9,
        metadata: {
          newTitle: 'VP of Sales',
          newCompany: 'TechCorp',
        },
        detectedAt: new Date(),
        matchedDefinitions: [],
      };

      const matches = await matcher.matchTrigger(trigger);

      expect(matches.length).toBeGreaterThan(0);
      expect(matches[0].triggerType).toBe('job_change');
    });

    it('should match triggers by keyword', async () => {
      const members = await memberRepo.findAll();
      await memberRepo.addTriggerDefinition(members[0].id, {
        triggerType: 'keyword_match',
        description: 'Technology keywords',
        keywords: ['startup', 'funding', 'venture'],
        priority: 2,
      });

      const trigger: DetectedTrigger = {
        id: 'trigger-2',
        contactId: 'contact-2',
        contactName: 'Jane Smith',
        triggerType: 'keyword_match',
        description: 'Mentioned startup funding in post',
        confidence: 0.85,
        metadata: {
          keyword: 'startup',
          context: 'Our startup just closed Series A funding',
        },
        detectedAt: new Date(),
        matchedDefinitions: [],
      };

      const matches = await matcher.matchTrigger(trigger);

      expect(matches.length).toBeGreaterThan(0);
      expect(matches.some((m) => m.matchReason.includes('keyword'))).toBe(true);
    });

    it('should filter by trigger type', async () => {
      const members = await memberRepo.findAll();
      await memberRepo.addTriggerDefinition(members[0].id, {
        triggerType: 'job_change',
        description: 'Job changes',
        priority: 1,
      });
      await memberRepo.addTriggerDefinition(members[0].id, {
        triggerType: 'life_event',
        description: 'Life events',
        priority: 1,
      });

      const trigger: DetectedTrigger = {
        id: 'trigger-3',
        contactId: 'contact-3',
        contactName: 'Bob Wilson',
        triggerType: 'life_event',
        description: 'Birthday coming up',
        confidence: 0.95,
        metadata: {},
        detectedAt: new Date(),
        matchedDefinitions: [],
      };

      const matches = await matcher.matchTrigger(trigger);

      expect(matches.every((m) => m.triggerType === 'life_event')).toBe(true);
    });

    it('should return empty array when no matches found', async () => {
      const trigger: DetectedTrigger = {
        id: 'trigger-4',
        contactId: 'contact-4',
        contactName: 'Unknown Person',
        triggerType: 'company_milestone',
        description: 'Company went public',
        confidence: 0.9,
        metadata: {},
        detectedAt: new Date(),
        matchedDefinitions: [],
      };

      const matches = await matcher.matchTrigger(trigger);

      expect(matches).toHaveLength(0);
    });

    it('should exclude inactive trigger definitions', async () => {
      const members = await memberRepo.findAll();
      await memberRepo.addTriggerDefinition(members[0].id, {
        triggerType: 'job_change',
        description: 'Inactive trigger',
        priority: 1,
        isActive: false,
      });

      const trigger: DetectedTrigger = {
        id: 'trigger-5',
        contactId: 'contact-5',
        contactName: 'Test User',
        triggerType: 'job_change',
        description: 'New job',
        confidence: 0.9,
        metadata: {},
        detectedAt: new Date(),
        matchedDefinitions: [],
      };

      const matches = await matcher.matchTrigger(trigger);

      expect(matches).toHaveLength(0);
    });

    it('should sort matches by priority and score', async () => {
      const members = await memberRepo.findAll();
      await memberRepo.addTriggerDefinition(members[0].id, {
        triggerType: 'job_change',
        description: 'Low priority',
        priority: 3,
      });
      await memberRepo.addTriggerDefinition(members[1].id, {
        triggerType: 'job_change',
        description: 'High priority',
        priority: 1,
      });

      const trigger: DetectedTrigger = {
        id: 'trigger-6',
        contactId: 'contact-6',
        contactName: 'Test User',
        triggerType: 'job_change',
        description: 'New job',
        confidence: 0.9,
        metadata: {},
        detectedAt: new Date(),
        matchedDefinitions: [],
      };

      const matches = await matcher.matchTrigger(trigger);

      expect(matches.length).toBe(2);
      // Higher priority (lower number) should come first
      expect(matches[0].priority).toBeLessThanOrEqual(matches[1].priority);
    });
  });

  describe('matchKeywords', () => {
    it('should find matching keywords', () => {
      const text = 'Our startup just raised Series A funding from venture capital';
      const keywords = ['startup', 'funding', 'ipo'];

      const matches = matcher.matchKeywords(text, keywords);

      expect(matches).toContain('startup');
      expect(matches).toContain('funding');
      expect(matches).not.toContain('ipo');
    });

    it('should be case insensitive', () => {
      const text = 'STARTUP growing fast with FUNDING';
      const keywords = ['startup', 'funding'];

      const matches = matcher.matchKeywords(text, keywords);

      expect(matches).toContain('startup');
      expect(matches).toContain('funding');
    });

    it('should handle empty inputs', () => {
      expect(matcher.matchKeywords('', ['startup'])).toHaveLength(0);
      expect(matcher.matchKeywords('some text', [])).toHaveLength(0);
    });
  });

  describe('calculateMatchScore', () => {
    it('should score exact type match higher', () => {
      const trigger: DetectedTrigger = {
        id: 't1',
        contactId: 'c1',
        contactName: 'Test',
        triggerType: 'job_change',
        description: 'New job',
        confidence: 0.9,
        metadata: {},
        detectedAt: new Date(),
        matchedDefinitions: [],
      };

      const definition: TriggerDefinition = {
        id: 'd1',
        memberId: 'm1',
        triggerType: 'job_change',
        description: 'Job changes',
        keywords: null,
        ageMin: null,
        ageMax: null,
        priority: 1,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const score = matcher.calculateMatchScore(trigger, definition);

      expect(score).toBeGreaterThan(0.5);
    });

    it('should boost score for keyword matches', () => {
      const trigger: DetectedTrigger = {
        id: 't1',
        contactId: 'c1',
        contactName: 'Test',
        triggerType: 'keyword_match',
        description: 'startup funding mentioned',
        confidence: 0.9,
        metadata: { keyword: 'startup' },
        detectedAt: new Date(),
        matchedDefinitions: [],
      };

      const definitionWithKeywords: TriggerDefinition = {
        id: 'd1',
        memberId: 'm1',
        triggerType: 'keyword_match',
        description: 'Startup keywords',
        keywords: ['startup', 'funding'],
        ageMin: null,
        ageMax: null,
        priority: 1,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const definitionWithoutKeywords: TriggerDefinition = {
        id: 'd2',
        memberId: 'm1',
        triggerType: 'keyword_match',
        description: 'General',
        keywords: null,
        ageMin: null,
        ageMax: null,
        priority: 1,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const scoreWith = matcher.calculateMatchScore(trigger, definitionWithKeywords);
      const scoreWithout = matcher.calculateMatchScore(trigger, definitionWithoutKeywords);

      expect(scoreWith).toBeGreaterThan(scoreWithout);
    });
  });

  describe('matchAll', () => {
    it('should match multiple triggers', async () => {
      const members = await memberRepo.findAll();
      await memberRepo.addTriggerDefinition(members[0].id, {
        triggerType: 'job_change',
        description: 'Job changes',
        priority: 1,
      });

      const triggers: DetectedTrigger[] = [
        {
          id: 't1',
          contactId: 'c1',
          contactName: 'User 1',
          triggerType: 'job_change',
          description: 'New job',
          confidence: 0.9,
          metadata: {},
          detectedAt: new Date(),
          matchedDefinitions: [],
        },
        {
          id: 't2',
          contactId: 'c2',
          contactName: 'User 2',
          triggerType: 'job_change',
          description: 'New job',
          confidence: 0.85,
          metadata: {},
          detectedAt: new Date(),
          matchedDefinitions: [],
        },
      ];

      const results = await matcher.matchAll(triggers);

      expect(results).toHaveLength(2);
      expect(results[0].matchedDefinitions.length).toBeGreaterThan(0);
      expect(results[1].matchedDefinitions.length).toBeGreaterThan(0);
    });

    it('should filter by minimum confidence', async () => {
      const members = await memberRepo.findAll();
      await memberRepo.addTriggerDefinition(members[0].id, {
        triggerType: 'job_change',
        description: 'Job changes',
        priority: 1,
      });

      const triggers: DetectedTrigger[] = [
        {
          id: 't1',
          contactId: 'c1',
          contactName: 'High confidence',
          triggerType: 'job_change',
          description: 'New job',
          confidence: 0.9,
          metadata: {},
          detectedAt: new Date(),
          matchedDefinitions: [],
        },
        {
          id: 't2',
          contactId: 'c2',
          contactName: 'Low confidence',
          triggerType: 'job_change',
          description: 'Maybe new job',
          confidence: 0.3,
          metadata: {},
          detectedAt: new Date(),
          matchedDefinitions: [],
        },
      ];

      const results = await matcher.matchAll(triggers, { minConfidence: 0.5 });

      expect(results).toHaveLength(1);
      expect(results[0].contactName).toBe('High confidence');
    });
  });
});
