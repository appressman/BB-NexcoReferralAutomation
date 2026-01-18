/**
 * Multi-source correlation service
 * Correlates contact data across LinkedIn and neXco sources
 */

import { eq, and, ne, like } from 'drizzle-orm';
import type { DrizzleDB } from '../../db/connection.js';
import { contacts } from '../../db/schema/contacts.js';
import { ContactRepository } from '../../domain/contact/repository.js';
import type { Contact } from '../../domain/contact/types.js';
import type { ProfileSnapshot } from './types.js';
import { calculateNameSimilarity } from '../../domain/contact/deduplication.js';

/**
 * Correlated contact result
 */
export interface CorrelatedContact {
  primaryContact: Contact;
  linkedContacts: Contact[];
  sources: string[];
  mergedMetadata: Record<string, unknown>;
  correlationConfidence: number;
}

/**
 * Enriched profile with data from all sources
 */
export interface EnrichedProfile {
  id: string;
  name: string;
  firstName: string | null;
  lastName: string | null;
  email: string | null;
  phone: string | null;
  company: string | null;
  jobTitle: string | null;
  linkedInId: string | null;
  linkedInUrl: string | null;
  estimatedBirthYear: number | null;
  location: string | null;
  sources: string[];
  metadata: Record<string, unknown>;
  lastInteractionAt: Date | null;
  completenessScore: number;
}

/**
 * Cross-source change detection result
 */
export interface CrossSourceChange {
  hasChange: boolean;
  changeType: 'company' | 'title' | 'location' | 'multiple' | null;
  confirmedBySources: number;
  confidence: number;
  details: Record<string, unknown>;
}

/**
 * Related contacts search options
 */
export interface RelatedContactsOptions {
  sameCompany?: boolean;
  sameLocation?: boolean;
  limit?: number;
}

/**
 * Correlates contact data from multiple sources
 */
export class SourceCorrelator {
  private db: DrizzleDB;
  private contactRepo: ContactRepository;

  constructor(db: DrizzleDB) {
    this.db = db;
    this.contactRepo = new ContactRepository(db);
  }

  /**
   * Find and correlate all contacts related to a given contact
   */
  async correlateContact(contactId: string): Promise<CorrelatedContact> {
    const primary = await this.contactRepo.findById(contactId);
    if (!primary) {
      throw new Error(`Contact not found: ${contactId}`);
    }

    const linkedContacts: Contact[] = [];
    const sources = new Set<string>([primary.source]);

    // Find by LinkedIn ID
    if (primary.linkedInId) {
      const byLinkedIn = await this.findByLinkedInId(primary.linkedInId, contactId);
      for (const contact of byLinkedIn) {
        if (!linkedContacts.some((c) => c.id === contact.id)) {
          linkedContacts.push(contact);
          sources.add(contact.source);
        }
      }
    }

    // Find by email
    if (primary.email) {
      const byEmail = await this.findByEmail(primary.email, contactId);
      for (const contact of byEmail) {
        if (!linkedContacts.some((c) => c.id === contact.id)) {
          linkedContacts.push(contact);
          sources.add(contact.source);
        }
      }
    }

    // Find by name + company
    if (primary.name && primary.company) {
      const byNameCompany = await this.findByNameAndCompany(
        primary.name,
        primary.company,
        contactId
      );
      for (const contact of byNameCompany) {
        if (!linkedContacts.some((c) => c.id === contact.id)) {
          linkedContacts.push(contact);
          sources.add(contact.source);
        }
      }
    }

    // Merge metadata from all contacts
    const mergedMetadata = this.mergeMetadata([primary, ...linkedContacts]);

    // Calculate correlation confidence
    const correlationConfidence = this.calculateCorrelationConfidence(
      primary,
      linkedContacts
    );

    return {
      primaryContact: primary,
      linkedContacts,
      sources: Array.from(sources),
      mergedMetadata,
      correlationConfidence,
    };
  }

  /**
   * Build an enriched profile from all correlated sources
   */
  async buildEnrichedProfile(contactId: string): Promise<EnrichedProfile> {
    const correlated = await this.correlateContact(contactId);
    const allContacts = [correlated.primaryContact, ...correlated.linkedContacts];

    // Sort by last interaction date to prefer more recent data
    allContacts.sort((a, b) => {
      const dateA = a.lastInteractionAt?.getTime() ?? 0;
      const dateB = b.lastInteractionAt?.getTime() ?? 0;
      return dateB - dateA;
    });

    // Build enriched profile by taking best available data
    const enriched: EnrichedProfile = {
      id: correlated.primaryContact.id,
      name: this.getBestValue(allContacts, 'name') ?? correlated.primaryContact.name,
      firstName: this.getBestValue(allContacts, 'firstName'),
      lastName: this.getBestValue(allContacts, 'lastName'),
      email: this.getBestValue(allContacts, 'email'),
      phone: this.getBestValue(allContacts, 'phone'),
      company: this.getBestValue(allContacts, 'company'),
      jobTitle: this.getBestValue(allContacts, 'jobTitle'),
      linkedInId: this.getBestValue(allContacts, 'linkedInId'),
      linkedInUrl: this.getBestValue(allContacts, 'linkedInUrl'),
      estimatedBirthYear: this.getBestValue(allContacts, 'estimatedBirthYear'),
      location: this.getBestValue(allContacts, 'location'),
      sources: correlated.sources,
      metadata: correlated.mergedMetadata,
      lastInteractionAt: this.getLatestInteraction(allContacts),
      completenessScore: 0,
    };

    // Calculate completeness score
    enriched.completenessScore = this.calculateCompleteness(enriched);

    return enriched;
  }

  /**
   * Detect changes confirmed across multiple sources
   */
  detectCrossSourceChanges(
    oldSnapshot: ProfileSnapshot,
    newSnapshots: ProfileSnapshot[]
  ): CrossSourceChange {
    const changes: Array<{ type: string; newValue: string | null; sources: number }> = [];

    // Check company changes
    const companyChanges = newSnapshots.filter(
      (s) =>
        s.company &&
        this.normalizeCompany(s.company) !== this.normalizeCompany(oldSnapshot.company)
    );
    if (companyChanges.length > 0) {
      changes.push({
        type: 'company',
        newValue: companyChanges[0].company,
        sources: companyChanges.length,
      });
    }

    // Check title changes
    const titleChanges = newSnapshots.filter(
      (s) =>
        s.jobTitle &&
        s.jobTitle.toLowerCase() !== oldSnapshot.jobTitle?.toLowerCase()
    );
    if (titleChanges.length > 0) {
      changes.push({
        type: 'title',
        newValue: titleChanges[0].jobTitle,
        sources: titleChanges.length,
      });
    }

    // Check location changes
    const locationChanges = newSnapshots.filter(
      (s) =>
        s.location &&
        s.location.toLowerCase() !== oldSnapshot.location?.toLowerCase()
    );
    if (locationChanges.length > 0) {
      changes.push({
        type: 'location',
        newValue: locationChanges[0].location,
        sources: locationChanges.length,
      });
    }

    if (changes.length === 0) {
      return {
        hasChange: false,
        changeType: null,
        confirmedBySources: 0,
        confidence: 0,
        details: {},
      };
    }

    // Calculate confidence based on source agreement
    const maxSources = newSnapshots.length;
    const mostConfirmedChange = changes.reduce((a, b) =>
      a.sources > b.sources ? a : b
    );
    const confidence = mostConfirmedChange.sources / maxSources;

    return {
      hasChange: true,
      changeType:
        changes.length > 1
          ? 'multiple'
          : (mostConfirmedChange.type as 'company' | 'title' | 'location'),
      confirmedBySources: mostConfirmedChange.sources,
      confidence,
      details: {
        changes: changes.map((c) => ({ type: c.type, newValue: c.newValue })),
      },
    };
  }

  /**
   * Find contacts related to the given contact
   */
  async findRelatedContacts(
    contactId: string,
    options: RelatedContactsOptions = {}
  ): Promise<Contact[]> {
    const primary = await this.contactRepo.findById(contactId);
    if (!primary) {
      return [];
    }

    const related: Contact[] = [];
    const limit = options.limit ?? 50;

    if (options.sameCompany && primary.company) {
      const sameCompany = this.db
        .select()
        .from(contacts)
        .where(
          and(
            eq(contacts.company, primary.company),
            ne(contacts.id, contactId)
          )
        )
        .limit(limit)
        .all();

      for (const row of sameCompany) {
        if (!related.some((c) => c.id === row.id)) {
          related.push(this.rowToContact(row));
        }
      }
    }

    if (options.sameLocation && primary.location) {
      // Fuzzy location matching
      const locationPrefix = primary.location.split(',')[0].trim();
      const sameLocation = this.db
        .select()
        .from(contacts)
        .where(
          and(
            like(contacts.location, `${locationPrefix}%`),
            ne(contacts.id, contactId)
          )
        )
        .limit(limit)
        .all();

      for (const row of sameLocation) {
        if (!related.some((c) => c.id === row.id)) {
          related.push(this.rowToContact(row));
        }
      }
    }

    return related.slice(0, limit);
  }

  // Private helper methods

  private async findByLinkedInId(
    linkedInId: string,
    excludeId: string
  ): Promise<Contact[]> {
    const rows = this.db
      .select()
      .from(contacts)
      .where(
        and(eq(contacts.linkedInId, linkedInId), ne(contacts.id, excludeId))
      )
      .all();

    return rows.map((row) => this.rowToContact(row));
  }

  private async findByEmail(email: string, excludeId: string): Promise<Contact[]> {
    const rows = this.db
      .select()
      .from(contacts)
      .where(
        and(eq(contacts.email, email.toLowerCase()), ne(contacts.id, excludeId))
      )
      .all();

    return rows.map((row) => this.rowToContact(row));
  }

  private async findByNameAndCompany(
    name: string,
    company: string,
    excludeId: string
  ): Promise<Contact[]> {
    // Get candidates with same company
    const candidates = this.db
      .select()
      .from(contacts)
      .where(
        and(eq(contacts.company, company), ne(contacts.id, excludeId))
      )
      .all();

    // Filter by name similarity
    return candidates
      .filter((row) => calculateNameSimilarity(row.name, name) > 0.8)
      .map((row) => this.rowToContact(row));
  }

  private mergeMetadata(contacts: Contact[]): Record<string, unknown> {
    const merged: Record<string, unknown> = {};

    for (const contact of contacts) {
      if (contact.metadata) {
        Object.assign(merged, contact.metadata);
      }
    }

    return merged;
  }

  private calculateCorrelationConfidence(
    primary: Contact,
    linked: Contact[]
  ): number {
    if (linked.length === 0) {
      return 1.0; // Single source, confident in what we have
    }

    let totalScore = 0;

    for (const contact of linked) {
      let score = 0;

      // LinkedIn ID match is very strong
      if (primary.linkedInId && primary.linkedInId === contact.linkedInId) {
        score = 1.0;
      }
      // Email match is strong
      else if (
        primary.email &&
        primary.email.toLowerCase() === contact.email?.toLowerCase()
      ) {
        score = 0.95;
      }
      // Name + company match
      else if (primary.name && primary.company) {
        const nameSim = calculateNameSimilarity(primary.name, contact.name);
        const companySim = calculateNameSimilarity(
          primary.company ?? '',
          contact.company ?? ''
        );
        score = (nameSim + companySim) / 2;
      }

      totalScore += score;
    }

    return totalScore / linked.length;
  }

  private getBestValue<T extends keyof Contact>(
    contacts: Contact[],
    field: T
  ): Contact[T] | null {
    for (const contact of contacts) {
      const value = contact[field];
      if (value !== null && value !== undefined && value !== '') {
        return value;
      }
    }
    return null;
  }

  private getLatestInteraction(contacts: Contact[]): Date | null {
    let latest: Date | null = null;

    for (const contact of contacts) {
      if (contact.lastInteractionAt) {
        if (!latest || contact.lastInteractionAt > latest) {
          latest = contact.lastInteractionAt;
        }
      }
    }

    return latest;
  }

  private calculateCompleteness(profile: EnrichedProfile): number {
    const fields = [
      profile.name,
      profile.email,
      profile.phone,
      profile.company,
      profile.jobTitle,
      profile.linkedInId,
      profile.location,
    ];

    const filledFields = fields.filter(
      (f) => f !== null && f !== undefined && f !== ''
    ).length;

    return filledFields / fields.length;
  }

  private normalizeCompany(company: string | null): string {
    if (!company) return '';
    return company
      .toLowerCase()
      .replace(/[,.'"-]/g, '')
      .replace(/\s+/g, '')
      .trim();
  }

  private rowToContact(row: typeof contacts.$inferSelect): Contact {
    return {
      id: row.id,
      name: row.name,
      firstName: row.firstName,
      lastName: row.lastName,
      email: row.email,
      phone: row.phone,
      company: row.company,
      jobTitle: row.jobTitle,
      linkedInId: row.linkedInId,
      linkedInUrl: row.linkedInUrl,
      estimatedBirthYear: row.estimatedBirthYear,
      location: row.location,
      source: row.source as 'linkedin' | 'nexco' | 'manual',
      sourceId: row.sourceId,
      metadata: row.metadata ? JSON.parse(row.metadata) : {},
      lastInteractionAt: row.lastInteractionAt,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }
}
