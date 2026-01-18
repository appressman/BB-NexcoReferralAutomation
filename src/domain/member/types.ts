/**
 * Member domain types
 */

export const TRIGGER_TYPES = [
  'job_change',
  'company_milestone',
  'life_event',
  'keyword_match',
  'age_based',
] as const;

export type TriggerType = (typeof TRIGGER_TYPES)[number];

/**
 * Member entity
 */
export interface Member {
  id: string;
  name: string;
  businessName: string;
  profession: string;
  industry: string | null;
  linkedInUrl: string | null;
  website: string | null;
  email: string | null;
  phone: string | null;
  location: string | null;
  chapterRole: string | null;
  profileUrl: string | null;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Referral criteria for a member
 */
export interface ReferralCriteria {
  id: string;
  memberId: string;
  keywords: string[];
  businessSizeMin: number | null;
  businessSizeMax: number | null;
  employeeCountMin: number | null;
  employeeCountMax: number | null;
  targetDemographics: string[];
  referralLanguage: string | null;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Trigger definition for a member
 */
export interface TriggerDefinition {
  id: string;
  memberId: string;
  triggerType: TriggerType;
  description: string;
  keywords: string[] | null;
  ageMin: number | null;
  ageMax: number | null;
  priority: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Input for creating a new member
 */
export interface CreateMemberInput {
  name: string;
  businessName: string;
  profession: string;
  industry?: string | null;
  linkedInUrl?: string | null;
  website?: string | null;
  email?: string | null;
  phone?: string | null;
  location?: string | null;
  chapterRole?: string | null;
  profileUrl?: string | null;
}

/**
 * Input for updating a member
 */
export interface UpdateMemberInput {
  name?: string;
  businessName?: string;
  profession?: string;
  industry?: string | null;
  linkedInUrl?: string | null;
  website?: string | null;
  email?: string | null;
  phone?: string | null;
  location?: string | null;
  chapterRole?: string | null;
  profileUrl?: string | null;
}

/**
 * Input for creating/updating referral criteria
 */
export interface ReferralCriteriaInput {
  keywords?: string[];
  businessSizeMin?: number | null;
  businessSizeMax?: number | null;
  employeeCountMin?: number | null;
  employeeCountMax?: number | null;
  targetDemographics?: string[];
  referralLanguage?: string | null;
}

/**
 * Input for creating a trigger definition
 */
export interface CreateTriggerInput {
  triggerType: TriggerType;
  description: string;
  keywords?: string[] | null;
  ageMin?: number | null;
  ageMax?: number | null;
  priority?: number;
  isActive?: boolean;
}
