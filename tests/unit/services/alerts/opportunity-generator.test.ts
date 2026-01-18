import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { OpportunityGenerator } from '../../../../src/services/alerts/opportunity-generator.js';
import { createTestDatabase, type DrizzleDB } from '../../../../src/db/connection.js';
import { runMigrations } from '../../../../src/db/migrate.js';
import { MemberRepository } from '../../../../src/domain/member/repository.js';
import { ContactRepository } from '../../../../src/domain/contact/repository.js';
import type { DetectedTrigger, MatchedTriggerDefinition } from '../../../../src/services/triggers/types.js';
import type { ReferralOpportunity, OpportunityPriority } from '../../../../src/services/alerts/types.js';
import Database from 'better-sqlite3';

describe('OpportunityGenerator', () => {
  let db: DrizzleDB;
  let generator: OpportunityGenerator;
  let memberRepo: MemberRepository;
  let contactRepo: ContactRepository;
  let memberId: string;
  let contactId: string;

  beforeEach(async () => {
    db = createTestDatabase();
    runMigrations(db);
    generator = new OpportunityGenerator(db);
    memberRepo = new MemberRepository(db);
    contactRepo = new ContactRepository(db);

    // Create test member
    const member = await memberRepo.create({
      name: 'Sarah Smith',
      businessName: 'Smith Insurance',
      profession: 'Insurance Broker',
      industry: 'Insurance',
    });
    memberId = member.id;

    // Add referral criteria
    await memberRepo.setReferralCriteria(memberId, {
      keywords: ['insurance', 'benefits', 'coverage'],
      referralLanguage: 'Sarah helps businesses protect their assets with comprehensive insurance solutions.',
    });

    // Create test contact
    const contact = await contactRepo.create({
      name: 'John Doe',
      firstName: 'John',
      lastName: 'Doe',
      email: 'john@example.com',
      phone: '+15551234567',
      company: 'TechCorp',
      jobTitle: 'VP of Operations',
      linkedInId: 'johndoe',
      linkedInUrl: 'https://linkedin.com/in/johndoe',
      estimatedBirthYear: null,
      location: 'Boston, MA',
      source: 'linkedin',
      sourceId: 'linkedin-johndoe',
      metadata: {},
      lastInteractionAt: new Date(),
    });
    contactId = contact.id;
  });

  afterEach(() => {
    const sqliteDb = (db as unknown as { $client: Database.Database }).$client;
    if (sqliteDb && typeof sqliteDb.close === 'function') {
      sqliteDb.close();
    }
  });

  const createDetectedTrigger = (
    overrides: Partial<DetectedTrigger> = {}
  ): DetectedTrigger => ({
    id: 'trigger-1',
    contactId,
    contactName: 'John Doe',
    triggerType: 'job_change',
    description: 'Started new role as VP of Operations at TechCorp',
    confidence: 0.9,
    metadata: {
      newTitle: 'VP of Operations',
      newCompany: 'TechCorp',
    },
    detectedAt: new Date(),
    matchedDefinitions: [],
    ...overrides,
  });

  const createMatchedDefinition = (
    overrides: Partial<MatchedTriggerDefinition> = {}
  ): MatchedTriggerDefinition => ({
    definitionId: 'def-1',
    memberId,
    memberName: 'Sarah Smith',
    triggerType: 'job_change',
    description: 'New executives at companies',
    matchScore: 0.85,
    matchReason: 'Job change detected',
    priority: 1,
    ...overrides,
  });

  describe('generateFromTrigger', () => {
    it('should generate opportunity from trigger with matched definitions', async () => {
      const trigger = createDetectedTrigger({
        matchedDefinitions: [createMatchedDefinition()],
      });

      const opportunities = await generator.generateFromTrigger(trigger);

      expect(opportunities).toHaveLength(1);
      expect(opportunities[0].contactId).toBe(contactId);
      expect(opportunities[0].memberId).toBe(memberId);
      expect(opportunities[0].triggerType).toBe('job_change');
      expect(opportunities[0].status).toBe('pending');
    });

    it('should generate multiple opportunities for multiple matches', async () => {
      // Create another member
      const member2 = await memberRepo.create({
        name: 'Tom Johnson',
        businessName: 'Johnson Financial',
        profession: 'Financial Advisor',
      });

      const trigger = createDetectedTrigger({
        matchedDefinitions: [
          createMatchedDefinition(),
          createMatchedDefinition({ memberId: member2.id, memberName: 'Tom Johnson' }),
        ],
      });

      const opportunities = await generator.generateFromTrigger(trigger);

      expect(opportunities).toHaveLength(2);
    });

    it('should calculate priority based on confidence and match score', async () => {
      const highConfidenceTrigger = createDetectedTrigger({
        confidence: 0.95,
        matchedDefinitions: [createMatchedDefinition({ matchScore: 0.95 })],
      });

      const lowConfidenceTrigger = createDetectedTrigger({
        confidence: 0.5,
        matchedDefinitions: [createMatchedDefinition({ matchScore: 0.5 })],
      });

      const highOpportunities = await generator.generateFromTrigger(highConfidenceTrigger);
      const lowOpportunities = await generator.generateFromTrigger(lowConfidenceTrigger);

      expect(highOpportunities[0].priority).toBe('high');
      expect(lowOpportunities[0].priority).toBe('low');
    });

    it('should include referral language from member criteria', async () => {
      const trigger = createDetectedTrigger({
        matchedDefinitions: [createMatchedDefinition()],
      });

      const opportunities = await generator.generateFromTrigger(trigger);

      expect(opportunities[0].referralLanguage).toContain('Sarah helps');
    });

    it('should generate suggested action based on trigger type', async () => {
      const trigger = createDetectedTrigger({
        matchedDefinitions: [createMatchedDefinition()],
      });

      const opportunities = await generator.generateFromTrigger(trigger);

      expect(opportunities[0].suggestedAction).toBeTruthy();
      expect(opportunities[0].suggestedAction.length).toBeGreaterThan(0);
    });

    it('should return empty array when no matches', async () => {
      const trigger = createDetectedTrigger({
        matchedDefinitions: [],
      });

      const opportunities = await generator.generateFromTrigger(trigger);

      expect(opportunities).toHaveLength(0);
    });
  });

  describe('generateFromTriggers', () => {
    it('should process multiple triggers', async () => {
      // Create second contact for second trigger
      const contact2 = await contactRepo.create({
        name: 'Jane Smith',
        firstName: 'Jane',
        lastName: 'Smith',
        email: 'jane@example.com',
        phone: null,
        company: 'OtherCorp',
        jobTitle: 'CTO',
        linkedInId: 'janesmith',
        linkedInUrl: 'https://linkedin.com/in/janesmith',
        estimatedBirthYear: null,
        location: 'Boston',
        source: 'linkedin',
        sourceId: 'linkedin-janesmith',
        metadata: {},
        lastInteractionAt: new Date(),
      });

      const triggers = [
        createDetectedTrigger({
          id: 't1',
          matchedDefinitions: [createMatchedDefinition()],
        }),
        createDetectedTrigger({
          id: 't2',
          contactId: contact2.id, // Different contact
          contactName: 'Jane Smith',
          matchedDefinitions: [createMatchedDefinition()],
        }),
      ];

      const opportunities = await generator.generateFromTriggers(triggers);

      expect(opportunities.length).toBe(2);
    });

    it('should filter by minimum confidence', async () => {
      const triggers = [
        createDetectedTrigger({
          id: 't1',
          confidence: 0.9,
          matchedDefinitions: [createMatchedDefinition()],
        }),
        createDetectedTrigger({
          id: 't2',
          confidence: 0.4,
          matchedDefinitions: [createMatchedDefinition()],
        }),
      ];

      const opportunities = await generator.generateFromTriggers(triggers, {
        minConfidence: 0.5,
      });

      expect(opportunities).toHaveLength(1);
    });

    it('should limit opportunities per member', async () => {
      const triggers = [
        createDetectedTrigger({
          id: 't1',
          matchedDefinitions: [createMatchedDefinition()],
        }),
        createDetectedTrigger({
          id: 't2',
          contactName: 'Jane Smith',
          matchedDefinitions: [createMatchedDefinition()],
        }),
        createDetectedTrigger({
          id: 't3',
          contactName: 'Bob Wilson',
          matchedDefinitions: [createMatchedDefinition()],
        }),
      ];

      const opportunities = await generator.generateFromTriggers(triggers, {
        maxPerMember: 2,
      });

      expect(opportunities.length).toBeLessThanOrEqual(2);
    });
  });

  describe('calculatePriority', () => {
    it('should return high priority for high confidence and score', () => {
      const priority = generator.calculatePriority(0.95, 0.95);
      expect(priority).toBe('high');
    });

    it('should return medium priority for moderate values', () => {
      const priority = generator.calculatePriority(0.7, 0.7);
      expect(priority).toBe('medium');
    });

    it('should return low priority for low values', () => {
      const priority = generator.calculatePriority(0.5, 0.5);
      expect(priority).toBe('low');
    });
  });

  describe('generateSuggestedAction', () => {
    it('should generate action for job_change', () => {
      const action = generator.generateSuggestedAction('job_change', {
        newTitle: 'CEO',
        newCompany: 'StartupCo',
      });

      expect(action).toContain('new role');
    });

    it('should generate action for life_event', () => {
      const action = generator.generateSuggestedAction('life_event', {
        eventType: 'birthday',
      });

      expect(action.length).toBeGreaterThan(0);
    });

    it('should generate action for company_milestone', () => {
      const action = generator.generateSuggestedAction('company_milestone', {
        milestone: 'funding',
      });

      expect(action.length).toBeGreaterThan(0);
    });
  });

  describe('deduplicateOpportunities', () => {
    it('should remove duplicate opportunities for same contact-member pair', async () => {
      const opportunities: ReferralOpportunity[] = [
        {
          id: '1',
          contactId,
          contactName: 'John Doe',
          memberId,
          memberName: 'Sarah Smith',
          triggerType: 'job_change',
          triggerDescription: 'First trigger',
          priority: 'high',
          status: 'pending',
          confidence: 0.9,
          suggestedAction: 'Reach out',
          referralLanguage: null,
          metadata: {
            triggerDetails: {},
            contactInfo: {
              company: null,
              jobTitle: null,
              email: null,
              phone: null,
              linkedInUrl: null,
            },
            matchScore: 0.9,
            matchReason: 'Test',
            sources: [],
          },
          createdAt: new Date(),
          updatedAt: new Date(),
          sentAt: null,
          viewedAt: null,
          expiresAt: null,
        },
        {
          id: '2',
          contactId,
          contactName: 'John Doe',
          memberId,
          memberName: 'Sarah Smith',
          triggerType: 'job_change',
          triggerDescription: 'Second trigger',
          priority: 'medium',
          status: 'pending',
          confidence: 0.8,
          suggestedAction: 'Reach out',
          referralLanguage: null,
          metadata: {
            triggerDetails: {},
            contactInfo: {
              company: null,
              jobTitle: null,
              email: null,
              phone: null,
              linkedInUrl: null,
            },
            matchScore: 0.8,
            matchReason: 'Test',
            sources: [],
          },
          createdAt: new Date(),
          updatedAt: new Date(),
          sentAt: null,
          viewedAt: null,
          expiresAt: null,
        },
      ];

      const deduped = generator.deduplicateOpportunities(opportunities);

      expect(deduped).toHaveLength(1);
      expect(deduped[0].confidence).toBe(0.9); // Should keep higher confidence
    });
  });
});
