/**
 * Member repository for database operations
 */

import { eq } from 'drizzle-orm';
import type { DrizzleDB } from '../../db/connection.js';
import { members, referralCriteria, triggerDefinitions } from '../../db/schema/members.js';
import { generateId } from '../../utils/uuid.js';
import { now } from '../../utils/timestamp.js';
import type {
  Member,
  ReferralCriteria,
  TriggerDefinition,
  CreateMemberInput,
  UpdateMemberInput,
  ReferralCriteriaInput,
  CreateTriggerInput,
  TriggerType,
} from './types.js';

export class MemberNotFoundError extends Error {
  constructor(id: string) {
    super(`Member not found: ${id}`);
    this.name = 'MemberNotFoundError';
  }
}

/**
 * Repository for member CRUD operations
 */
export class MemberRepository {
  constructor(private db: DrizzleDB) {}

  /**
   * Create a new member
   */
  async create(input: CreateMemberInput): Promise<Member> {
    const id = generateId();
    const timestamp = now();

    const row = {
      id,
      name: input.name,
      businessName: input.businessName,
      profession: input.profession,
      industry: input.industry ?? null,
      linkedInUrl: input.linkedInUrl ?? null,
      website: input.website ?? null,
      email: input.email ?? null,
      phone: input.phone ?? null,
      location: input.location ?? null,
      chapterRole: input.chapterRole ?? null,
      profileUrl: input.profileUrl ?? null,
      createdAt: timestamp,
      updatedAt: timestamp,
    };

    this.db.insert(members).values(row).run();

    return this.rowToMember(row);
  }

  /**
   * Find a member by ID
   */
  async findById(id: string): Promise<Member | null> {
    const row = this.db.select().from(members).where(eq(members.id, id)).get();

    return row ? this.rowToMember(row) : null;
  }

  /**
   * Find a member by exact name match
   */
  async findByName(name: string): Promise<Member | null> {
    const row = this.db.select().from(members).where(eq(members.name, name)).get();

    return row ? this.rowToMember(row) : null;
  }

  /**
   * Get all members ordered by name
   */
  async findAll(): Promise<Member[]> {
    const rows = this.db.select().from(members).orderBy(members.name).all();

    return rows.map((row) => this.rowToMember(row));
  }

  /**
   * Update a member
   */
  async update(id: string, input: UpdateMemberInput): Promise<Member> {
    const existing = await this.findById(id);
    if (!existing) {
      throw new MemberNotFoundError(id);
    }

    const updateData: Record<string, unknown> = {
      updatedAt: now(),
    };

    // Only include provided fields
    if (input.name !== undefined) updateData['name'] = input.name;
    if (input.businessName !== undefined) updateData['businessName'] = input.businessName;
    if (input.profession !== undefined) updateData['profession'] = input.profession;
    if (input.industry !== undefined) updateData['industry'] = input.industry;
    if (input.linkedInUrl !== undefined) updateData['linkedInUrl'] = input.linkedInUrl;
    if (input.website !== undefined) updateData['website'] = input.website;
    if (input.email !== undefined) updateData['email'] = input.email;
    if (input.phone !== undefined) updateData['phone'] = input.phone;
    if (input.location !== undefined) updateData['location'] = input.location;
    if (input.chapterRole !== undefined) updateData['chapterRole'] = input.chapterRole;
    if (input.profileUrl !== undefined) updateData['profileUrl'] = input.profileUrl;

    this.db.update(members).set(updateData).where(eq(members.id, id)).run();

    const updated = await this.findById(id);
    return updated!;
  }

  /**
   * Delete a member (cascades to criteria and triggers)
   */
  async delete(id: string): Promise<void> {
    const existing = await this.findById(id);
    if (!existing) {
      throw new MemberNotFoundError(id);
    }

    this.db.delete(members).where(eq(members.id, id)).run();
  }

  /**
   * Set referral criteria for a member (upsert)
   */
  async setReferralCriteria(
    memberId: string,
    input: ReferralCriteriaInput
  ): Promise<ReferralCriteria> {
    const existing = await this.getReferralCriteria(memberId);
    const timestamp = now();

    if (existing) {
      // Update existing criteria
      const updateData: Record<string, unknown> = {
        updatedAt: timestamp,
      };

      if (input.keywords !== undefined) {
        updateData['keywords'] = JSON.stringify(input.keywords);
      }
      if (input.businessSizeMin !== undefined) {
        updateData['businessSizeMin'] = input.businessSizeMin;
      }
      if (input.businessSizeMax !== undefined) {
        updateData['businessSizeMax'] = input.businessSizeMax;
      }
      if (input.employeeCountMin !== undefined) {
        updateData['employeeCountMin'] = input.employeeCountMin;
      }
      if (input.employeeCountMax !== undefined) {
        updateData['employeeCountMax'] = input.employeeCountMax;
      }
      if (input.targetDemographics !== undefined) {
        updateData['targetDemographics'] = JSON.stringify(input.targetDemographics);
      }
      if (input.referralLanguage !== undefined) {
        updateData['referralLanguage'] = input.referralLanguage;
      }

      this.db
        .update(referralCriteria)
        .set(updateData)
        .where(eq(referralCriteria.memberId, memberId))
        .run();

      return (await this.getReferralCriteria(memberId))!;
    } else {
      // Create new criteria
      const id = generateId();
      const row = {
        id,
        memberId,
        keywords: input.keywords ? JSON.stringify(input.keywords) : null,
        businessSizeMin: input.businessSizeMin ?? null,
        businessSizeMax: input.businessSizeMax ?? null,
        employeeCountMin: input.employeeCountMin ?? null,
        employeeCountMax: input.employeeCountMax ?? null,
        targetDemographics: input.targetDemographics
          ? JSON.stringify(input.targetDemographics)
          : null,
        referralLanguage: input.referralLanguage ?? null,
        createdAt: timestamp,
        updatedAt: timestamp,
      };

      this.db.insert(referralCriteria).values(row).run();

      return this.rowToCriteria(row);
    }
  }

  /**
   * Get referral criteria for a member
   */
  async getReferralCriteria(memberId: string): Promise<ReferralCriteria | null> {
    const row = this.db
      .select()
      .from(referralCriteria)
      .where(eq(referralCriteria.memberId, memberId))
      .get();

    return row ? this.rowToCriteria(row) : null;
  }

  /**
   * Add a trigger definition for a member
   */
  async addTriggerDefinition(
    memberId: string,
    input: CreateTriggerInput
  ): Promise<TriggerDefinition> {
    const id = generateId();
    const timestamp = now();

    const row = {
      id,
      memberId,
      triggerType: input.triggerType,
      description: input.description,
      keywords: input.keywords ? JSON.stringify(input.keywords) : null,
      ageMin: input.ageMin ?? null,
      ageMax: input.ageMax ?? null,
      priority: input.priority ?? 1,
      isActive: input.isActive ?? true,
      createdAt: timestamp,
      updatedAt: timestamp,
    };

    this.db.insert(triggerDefinitions).values(row).run();

    return this.rowToTrigger(row);
  }

  /**
   * Get all trigger definitions for a member
   */
  async getTriggerDefinitions(memberId: string): Promise<TriggerDefinition[]> {
    const rows = this.db
      .select()
      .from(triggerDefinitions)
      .where(eq(triggerDefinitions.memberId, memberId))
      .orderBy(triggerDefinitions.priority)
      .all();

    return rows.map((row) => this.rowToTrigger(row));
  }

  /**
   * Delete a trigger definition
   */
  async deleteTriggerDefinition(id: string): Promise<void> {
    this.db.delete(triggerDefinitions).where(eq(triggerDefinitions.id, id)).run();
  }

  // Helper methods to convert database rows to domain objects

  private rowToMember(row: typeof members.$inferSelect): Member {
    return {
      id: row.id,
      name: row.name,
      businessName: row.businessName,
      profession: row.profession,
      industry: row.industry,
      linkedInUrl: row.linkedInUrl,
      website: row.website,
      email: row.email,
      phone: row.phone,
      location: row.location,
      chapterRole: row.chapterRole,
      profileUrl: row.profileUrl,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }

  private rowToCriteria(row: typeof referralCriteria.$inferSelect): ReferralCriteria {
    return {
      id: row.id,
      memberId: row.memberId,
      keywords: row.keywords ? JSON.parse(row.keywords) : [],
      businessSizeMin: row.businessSizeMin,
      businessSizeMax: row.businessSizeMax,
      employeeCountMin: row.employeeCountMin,
      employeeCountMax: row.employeeCountMax,
      targetDemographics: row.targetDemographics ? JSON.parse(row.targetDemographics) : [],
      referralLanguage: row.referralLanguage,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }

  private rowToTrigger(row: typeof triggerDefinitions.$inferSelect): TriggerDefinition {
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
