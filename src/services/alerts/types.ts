/**
 * Alert and referral opportunity types
 */

import type { TriggerType } from '../../domain/member/types.js';

/**
 * Priority levels for referral opportunities
 */
export type OpportunityPriority = 'high' | 'medium' | 'low';

/**
 * Status of a referral opportunity
 */
export type OpportunityStatus =
  | 'pending'
  | 'sent'
  | 'viewed'
  | 'acted_upon'
  | 'converted'
  | 'dismissed';

/**
 * Referral opportunity entity
 */
export interface ReferralOpportunity {
  id: string;
  contactId: string;
  contactName: string;
  memberId: string;
  memberName: string;
  triggerType: TriggerType;
  triggerDescription: string;
  priority: OpportunityPriority;
  status: OpportunityStatus;
  confidence: number;
  suggestedAction: string;
  referralLanguage: string | null;
  metadata: OpportunityMetadata;
  createdAt: Date;
  updatedAt: Date;
  sentAt: Date | null;
  viewedAt: Date | null;
  expiresAt: Date | null;
}

/**
 * Metadata for referral opportunities
 */
export interface OpportunityMetadata {
  triggerDetails: Record<string, unknown>;
  contactInfo: {
    company: string | null;
    jobTitle: string | null;
    email: string | null;
    phone: string | null;
    linkedInUrl: string | null;
  };
  matchScore: number;
  matchReason: string;
  sources: string[];
}

/**
 * Input for creating a referral opportunity
 */
export interface CreateOpportunityInput {
  contactId: string;
  contactName: string;
  memberId: string;
  memberName: string;
  triggerType: TriggerType;
  triggerDescription: string;
  priority?: OpportunityPriority;
  confidence: number;
  suggestedAction?: string;
  referralLanguage?: string | null;
  metadata: Partial<OpportunityMetadata>;
  expiresAt?: Date | null;
}

/**
 * Options for generating opportunities
 */
export interface OpportunityGenerationOptions {
  minConfidence?: number;
  maxPerMember?: number;
  excludeExpired?: boolean;
  priorityBoost?: {
    triggerTypes?: TriggerType[];
    minMatchScore?: number;
  };
}

/**
 * Alert message for notification
 */
export interface AlertMessage {
  id: string;
  opportunityId: string;
  recipientId: string;
  recipientName: string;
  recipientEmail: string | null;
  channel: 'email' | 'sms' | 'ghl' | 'slack';
  subject: string;
  body: string;
  htmlBody: string | null;
  priority: OpportunityPriority;
  scheduledFor: Date;
  sentAt: Date | null;
  metadata: Record<string, unknown>;
}

/**
 * Alert formatting options
 */
export interface AlertFormatOptions {
  includeContactDetails?: boolean;
  includeActionSuggestions?: boolean;
  includeReferralLanguage?: boolean;
  maxLength?: number;
  format?: 'plain' | 'html' | 'markdown';
}

/**
 * Alert queue item
 */
export interface QueuedAlert {
  id: string;
  alert: AlertMessage;
  attempts: number;
  maxAttempts: number;
  nextAttemptAt: Date;
  lastError: string | null;
  status: 'pending' | 'processing' | 'sent' | 'failed';
  createdAt: Date;
  updatedAt: Date;
}

/**
 * GHL integration types
 */
export interface GHLContactUpdate {
  contactId: string;
  fields: Record<string, unknown>;
  tags?: string[];
  notes?: string;
}

export interface GHLOpportunityCreate {
  contactId: string;
  pipelineId: string;
  stageId: string;
  name: string;
  value?: number;
  source?: string;
  customFields?: Record<string, unknown>;
}

export interface GHLTaskCreate {
  contactId?: string;
  assignedTo: string;
  title: string;
  description?: string;
  dueDate: Date;
  priority?: 'low' | 'medium' | 'high';
}

/**
 * Alert types for notification system
 */
export type AlertType = 'new_opportunity' | 'high_priority' | 'digest';
export type AlertPriority = 'high' | 'medium' | 'low';

/**
 * Alert details for notification content
 */
export interface AlertDetails {
  contactName: string;
  contactCompany: string | null;
  contactTitle: string | null;
  memberName: string;
  memberBusiness: string;
  triggerReason: string;
  matchScore: number;
  suggestedLanguage: string;
  contactUrl: string | null;
  linkedInUrl: string | null;
}

/**
 * Alert entity for notifications
 */
export interface Alert {
  id: string;
  opportunityId: string;
  type: AlertType;
  priority: AlertPriority;
  title: string;
  summary: string;
  details: AlertDetails;
  createdAt: number;
  sentAt: number | null;
}

/**
 * Digest summary statistics
 */
export interface DigestSummary {
  totalOpportunities: number;
  byMember: Array<{ memberName: string; count: number }>;
  highPriorityCount: number;
}

/**
 * Alert digest containing multiple alerts
 */
export interface AlertDigest {
  id: string;
  alerts: Alert[];
  period: { start: number; end: number };
  summary: DigestSummary;
  createdAt: number;
}

/**
 * Opportunity with additional details for alert building
 */
export interface OpportunityWithDetails extends ReferralOpportunity {
  member?: {
    id: string;
    name: string;
    businessName: string | null;
  };
  contact?: {
    id: string;
    name: string;
    company: string | null;
    jobTitle: string | null;
    linkedInUrl: string | null;
  };
}
