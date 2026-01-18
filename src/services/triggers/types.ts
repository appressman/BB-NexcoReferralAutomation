/**
 * Trigger detection types
 */

import type { TriggerType } from '../../domain/member/types.js';

/**
 * Job change detection result
 */
export interface JobChangeResult {
  hasChange: boolean;
  changeType: JobChangeType | null;
  previousCompany: string | null;
  currentCompany: string | null;
  previousTitle: string | null;
  currentTitle: string | null;
  detectedAt: Date;
  confidence: number;
}

export type JobChangeType = 'new_job' | 'promotion' | 'company_change' | 'title_change' | 'industry_change';

/**
 * Profile snapshot for change detection
 */
export interface ProfileSnapshot {
  contactId: string;
  linkedInId: string | null;
  name: string;
  company: string | null;
  jobTitle: string | null;
  industry: string | null;
  location: string | null;
  snapshotAt: Date;
}

/**
 * Detected trigger event
 */
export interface DetectedTrigger {
  id: string;
  contactId: string;
  contactName: string;
  triggerType: TriggerType;
  description: string;
  confidence: number;
  metadata: Record<string, unknown>;
  detectedAt: Date;
  matchedDefinitions: MatchedTriggerDefinition[];
}

/**
 * Matched trigger definition with score
 */
export interface MatchedTriggerDefinition {
  definitionId: string;
  memberId: string;
  memberName: string;
  triggerType: TriggerType;
  description: string;
  matchScore: number;
  matchReason: string;
  priority: number;
}

/**
 * Trigger detection options
 */
export interface TriggerDetectionOptions {
  minConfidence?: number;
  triggerTypes?: TriggerType[];
  includeInactive?: boolean;
}

/**
 * Job change detection options
 */
export interface JobChangeDetectionOptions {
  /** Minimum days between snapshots to consider as a change */
  minDaysBetweenChanges?: number;
  /** Include title-only changes without company change */
  detectTitleChanges?: boolean;
  /** Minimum confidence threshold */
  minConfidence?: number;
}

/**
 * Life event types for detection
 */
export type LifeEventType =
  | 'birthday'
  | 'work_anniversary'
  | 'graduation'
  | 'marriage'
  | 'new_baby'
  | 'relocation'
  | 'retirement';

/**
 * Life event detection result
 */
export interface LifeEventResult {
  eventType: LifeEventType;
  contactId: string;
  confidence: number;
  eventDate: Date | null;
  metadata: Record<string, unknown>;
  detectedAt: Date;
}

/**
 * Keyword match result
 */
export interface KeywordMatchResult {
  contactId: string;
  keywords: string[];
  matchedIn: 'title' | 'company' | 'headline' | 'about' | 'post';
  context: string;
  confidence: number;
  detectedAt: Date;
}
