/**
 * Event matcher service
 * Matches detected triggers against member trigger definitions
 */

import { eq, and } from 'drizzle-orm';
import type { DrizzleDB } from '../../db/connection.js';
import { triggerDefinitions, members } from '../../db/schema/members.js';
import type { TriggerDefinition, TriggerType } from '../../domain/member/types.js';
import type {
  DetectedTrigger,
  MatchedTriggerDefinition,
  TriggerDetectionOptions,
} from './types.js';

const DEFAULT_OPTIONS: TriggerDetectionOptions = {
  minConfidence: 0.5,
  includeInactive: false,
};

/**
 * Matches detected triggers against member trigger definitions
 */
export class EventMatcher {
  private db: DrizzleDB;

  constructor(db: DrizzleDB) {
    this.db = db;
  }

  /**
   * Match a detected trigger against all trigger definitions
   */
  async matchTrigger(trigger: DetectedTrigger): Promise<MatchedTriggerDefinition[]> {
    // Get all active trigger definitions of the matching type
    const definitions = await this.getMatchingDefinitions(trigger.triggerType);

    if (definitions.length === 0) {
      return [];
    }

    const matches: MatchedTriggerDefinition[] = [];

    for (const def of definitions) {
      const score = this.calculateMatchScore(trigger, def.definition);

      if (score > 0) {
        matches.push({
          definitionId: def.definition.id,
          memberId: def.definition.memberId,
          memberName: def.memberName,
          triggerType: def.definition.triggerType,
          description: def.definition.description,
          matchScore: score,
          matchReason: this.getMatchReason(trigger, def.definition, score),
          priority: def.definition.priority,
        });
      }
    }

    // Sort by priority (lower is higher priority) and then by score
    return matches.sort((a, b) => {
      if (a.priority !== b.priority) {
        return a.priority - b.priority;
      }
      return b.matchScore - a.matchScore;
    });
  }

  /**
   * Match multiple triggers and return with their matches
   */
  async matchAll(
    triggers: DetectedTrigger[],
    options?: Partial<TriggerDetectionOptions>
  ): Promise<DetectedTrigger[]> {
    const opts = { ...DEFAULT_OPTIONS, ...options };

    // Filter by confidence
    const filteredTriggers = triggers.filter(
      (t) => t.confidence >= (opts.minConfidence ?? 0)
    );

    // Match each trigger
    const results: DetectedTrigger[] = [];

    for (const trigger of filteredTriggers) {
      const matches = await this.matchTrigger(trigger);
      results.push({
        ...trigger,
        matchedDefinitions: matches,
      });
    }

    return results;
  }

  /**
   * Calculate match score between a trigger and definition
   */
  calculateMatchScore(trigger: DetectedTrigger, definition: TriggerDefinition): number {
    let score = 0;

    // Type match is required
    if (trigger.triggerType !== definition.triggerType) {
      return 0;
    }

    // Base score for type match
    score = 0.5;

    // Keyword matching
    if (definition.keywords && definition.keywords.length > 0) {
      const textToSearch = [
        trigger.description,
        String(trigger.metadata?.newTitle || ''),
        String(trigger.metadata?.newCompany || ''),
        String(trigger.metadata?.context || ''),
        String(trigger.metadata?.keyword || ''),
      ].join(' ');

      const matchedKeywords = this.matchKeywords(textToSearch, definition.keywords);
      if (matchedKeywords.length > 0) {
        const keywordBoost = Math.min(matchedKeywords.length * 0.15, 0.4);
        score += keywordBoost;
      }
    } else {
      // No keywords defined means general match - slight boost
      score += 0.1;
    }

    // Age-based matching for age_based triggers
    if (trigger.triggerType === 'age_based' && trigger.metadata?.estimatedAge) {
      const age = trigger.metadata.estimatedAge as number;
      if (definition.ageMin !== null && age < definition.ageMin) {
        return 0; // Below minimum age
      }
      if (definition.ageMax !== null && age > definition.ageMax) {
        return 0; // Above maximum age
      }
      score += 0.2; // Age match bonus
    }

    // Confidence multiplier
    score *= trigger.confidence;

    return Math.min(score, 1.0);
  }

  /**
   * Match keywords in text
   */
  matchKeywords(text: string, keywords: string[]): string[] {
    if (!text || !keywords || keywords.length === 0) {
      return [];
    }

    const lowerText = text.toLowerCase();
    return keywords.filter((keyword) => lowerText.includes(keyword.toLowerCase()));
  }

  /**
   * Get match reason description
   */
  private getMatchReason(
    trigger: DetectedTrigger,
    definition: TriggerDefinition,
    score: number
  ): string {
    const reasons: string[] = [];

    reasons.push(`Trigger type: ${trigger.triggerType}`);

    if (definition.keywords && definition.keywords.length > 0) {
      const textToSearch = [
        trigger.description,
        String(trigger.metadata?.newTitle || ''),
        String(trigger.metadata?.keyword || ''),
      ].join(' ');

      const matchedKeywords = this.matchKeywords(textToSearch, definition.keywords);
      if (matchedKeywords.length > 0) {
        reasons.push(`Matched keywords: ${matchedKeywords.join(', ')}`);
      }
    }

    reasons.push(`Score: ${(score * 100).toFixed(0)}%`);

    return reasons.join('; ');
  }

  /**
   * Get trigger definitions matching a specific type
   */
  private async getMatchingDefinitions(
    triggerType: TriggerType
  ): Promise<Array<{ definition: TriggerDefinition; memberName: string }>> {
    const rows = this.db
      .select({
        definition: triggerDefinitions,
        member: members,
      })
      .from(triggerDefinitions)
      .innerJoin(members, eq(triggerDefinitions.memberId, members.id))
      .where(
        and(
          eq(triggerDefinitions.triggerType, triggerType),
          eq(triggerDefinitions.isActive, true)
        )
      )
      .all();

    return rows.map((row) => ({
      definition: this.rowToTriggerDefinition(row.definition),
      memberName: row.member.name,
    }));
  }

  /**
   * Convert database row to TriggerDefinition
   */
  private rowToTriggerDefinition(row: typeof triggerDefinitions.$inferSelect): TriggerDefinition {
    return {
      id: row.id,
      memberId: row.memberId,
      triggerType: row.triggerType as TriggerType,
      description: row.description,
      keywords: row.keywords ? JSON.parse(row.keywords) : null,
      ageMin: row.ageMin,
      ageMax: row.ageMax,
      priority: row.priority ?? 1,
      isActive: row.isActive ?? true,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }
}
