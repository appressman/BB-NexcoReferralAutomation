/**
 * Referral opportunity generator service
 * Creates referral opportunities from detected triggers and matched definitions
 */

import type { DrizzleDB } from '../../db/connection.js';
import { MemberRepository } from '../../domain/member/repository.js';
import { ContactRepository } from '../../domain/contact/repository.js';
import type { TriggerType } from '../../domain/member/types.js';
import type { DetectedTrigger, MatchedTriggerDefinition } from '../triggers/types.js';
import type {
  ReferralOpportunity,
  OpportunityPriority,
  OpportunityMetadata,
  OpportunityGenerationOptions,
} from './types.js';
import { generateId } from '../../utils/uuid.js';

const DEFAULT_OPTIONS: OpportunityGenerationOptions = {
  minConfidence: 0.5,
  maxPerMember: 10,
  excludeExpired: true,
};

// Priority thresholds
const HIGH_PRIORITY_THRESHOLD = 0.8;
const MEDIUM_PRIORITY_THRESHOLD = 0.6;

// Default expiration days
const DEFAULT_EXPIRATION_DAYS = 30;

/**
 * Generates referral opportunities from triggers
 */
export class OpportunityGenerator {
  private db: DrizzleDB;
  private memberRepo: MemberRepository;
  private contactRepo: ContactRepository;

  constructor(db: DrizzleDB) {
    this.db = db;
    this.memberRepo = new MemberRepository(db);
    this.contactRepo = new ContactRepository(db);
  }

  /**
   * Generate opportunities from a single trigger
   */
  async generateFromTrigger(trigger: DetectedTrigger): Promise<ReferralOpportunity[]> {
    if (trigger.matchedDefinitions.length === 0) {
      return [];
    }

    const opportunities: ReferralOpportunity[] = [];
    const contact = await this.contactRepo.findById(trigger.contactId);

    for (const match of trigger.matchedDefinitions) {
      const opportunity = await this.createOpportunity(trigger, match, contact);
      opportunities.push(opportunity);
    }

    return opportunities;
  }

  /**
   * Generate opportunities from multiple triggers
   */
  async generateFromTriggers(
    triggers: DetectedTrigger[],
    options?: Partial<OpportunityGenerationOptions>
  ): Promise<ReferralOpportunity[]> {
    const opts = { ...DEFAULT_OPTIONS, ...options };

    // Filter by confidence
    const filteredTriggers = triggers.filter(
      (t) => t.confidence >= (opts.minConfidence ?? 0)
    );

    const allOpportunities: ReferralOpportunity[] = [];

    for (const trigger of filteredTriggers) {
      const opportunities = await this.generateFromTrigger(trigger);
      allOpportunities.push(...opportunities);
    }

    // Deduplicate
    let deduped = this.deduplicateOpportunities(allOpportunities);

    // Limit per member if specified
    if (opts.maxPerMember) {
      deduped = this.limitPerMember(deduped, opts.maxPerMember);
    }

    return deduped;
  }

  /**
   * Calculate priority based on confidence and match score
   */
  calculatePriority(confidence: number, matchScore: number): OpportunityPriority {
    const combinedScore = (confidence + matchScore) / 2;

    if (combinedScore >= HIGH_PRIORITY_THRESHOLD) {
      return 'high';
    }
    if (combinedScore >= MEDIUM_PRIORITY_THRESHOLD) {
      return 'medium';
    }
    return 'low';
  }

  /**
   * Generate suggested action based on trigger type
   */
  generateSuggestedAction(
    triggerType: TriggerType,
    metadata: Record<string, unknown>
  ): string {
    switch (triggerType) {
      case 'job_change':
        const newTitle = metadata.newTitle as string | undefined;
        const newCompany = metadata.newCompany as string | undefined;
        if (newTitle && newCompany) {
          return `Congratulate them on their new role as ${newTitle} at ${newCompany}. This transition often brings new needs and opportunities.`;
        }
        return 'Congratulate them on their new role. Career transitions often create opportunities for new business relationships.';

      case 'company_milestone':
        const milestone = metadata.milestone as string | undefined;
        if (milestone === 'funding') {
          return 'Congratulate them on the funding round. Growing companies often need expanded services.';
        }
        return 'Reach out to congratulate them on the company milestone. This could indicate growth and new needs.';

      case 'life_event':
        const eventType = metadata.eventType as string | undefined;
        if (eventType === 'birthday') {
          return 'Send birthday wishes. Personal touches strengthen business relationships.';
        }
        if (eventType === 'work_anniversary') {
          return 'Congratulate them on their work anniversary. Milestones are great conversation starters.';
        }
        return 'Reach out with congratulations on their life event. Personal milestones are great for reconnecting.';

      case 'keyword_match':
        const keyword = metadata.keyword as string | undefined;
        if (keyword) {
          return `They mentioned "${keyword}" which aligns with your services. Consider reaching out to explore their needs.`;
        }
        return 'Their recent activity indicates potential interest in your services.';

      case 'age_based':
        return 'Based on their profile, they may be entering a life stage where your services would be valuable.';

      default:
        return 'This contact shows signs of potential interest. Consider reaching out to explore opportunities.';
    }
  }

  /**
   * Remove duplicate opportunities for same contact-member pair
   */
  deduplicateOpportunities(opportunities: ReferralOpportunity[]): ReferralOpportunity[] {
    const seen = new Map<string, ReferralOpportunity>();

    for (const opp of opportunities) {
      const key = `${opp.contactId}:${opp.memberId}`;
      const existing = seen.get(key);

      if (!existing || opp.confidence > existing.confidence) {
        seen.set(key, opp);
      }
    }

    return Array.from(seen.values());
  }

  /**
   * Create a single opportunity from trigger and match
   */
  private async createOpportunity(
    trigger: DetectedTrigger,
    match: MatchedTriggerDefinition,
    contact: Awaited<ReturnType<typeof this.contactRepo.findById>>
  ): Promise<ReferralOpportunity> {
    // Get member and their referral criteria
    const member = await this.memberRepo.findById(match.memberId);
    const criteria = member ? await this.memberRepo.getReferralCriteria(member.id) : null;

    const priority = this.calculatePriority(trigger.confidence, match.matchScore);
    const suggestedAction = this.generateSuggestedAction(
      trigger.triggerType,
      trigger.metadata
    );

    const metadata: OpportunityMetadata = {
      triggerDetails: trigger.metadata,
      contactInfo: {
        company: contact?.company ?? null,
        jobTitle: contact?.jobTitle ?? null,
        email: contact?.email ?? null,
        phone: contact?.phone ?? null,
        linkedInUrl: contact?.linkedInUrl ?? null,
      },
      matchScore: match.matchScore,
      matchReason: match.matchReason,
      sources: contact?.source ? [contact.source] : [],
    };

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + DEFAULT_EXPIRATION_DAYS);

    return {
      id: generateId(),
      contactId: trigger.contactId,
      contactName: trigger.contactName,
      memberId: match.memberId,
      memberName: match.memberName,
      triggerType: trigger.triggerType,
      triggerDescription: trigger.description,
      priority,
      status: 'pending',
      confidence: trigger.confidence,
      suggestedAction,
      referralLanguage: criteria?.referralLanguage ?? null,
      metadata,
      createdAt: new Date(),
      updatedAt: new Date(),
      sentAt: null,
      viewedAt: null,
      expiresAt,
    };
  }

  /**
   * Limit opportunities per member
   */
  private limitPerMember(
    opportunities: ReferralOpportunity[],
    maxPerMember: number
  ): ReferralOpportunity[] {
    const memberCounts = new Map<string, number>();
    const limited: ReferralOpportunity[] = [];

    // Sort by priority and confidence first
    const sorted = [...opportunities].sort((a, b) => {
      const priorityOrder = { high: 0, medium: 1, low: 2 };
      if (priorityOrder[a.priority] !== priorityOrder[b.priority]) {
        return priorityOrder[a.priority] - priorityOrder[b.priority];
      }
      return b.confidence - a.confidence;
    });

    for (const opp of sorted) {
      const count = memberCounts.get(opp.memberId) ?? 0;
      if (count < maxPerMember) {
        limited.push(opp);
        memberCounts.set(opp.memberId, count + 1);
      }
    }

    return limited;
  }
}
