/**
 * Contact sync service
 * Coordinates syncing contacts from multiple sources with deduplication
 */

import type { DrizzleDB } from '../../db/connection.js';
import { ContactRepository } from '../../domain/contact/repository.js';
import type { Contact, CreateContactInput } from '../../domain/contact/types.js';
import { findDuplicateContacts, calculateOverallSimilarity } from '../../domain/contact/deduplication.js';
import type {
  SyncOptions,
  SyncResult,
  SyncSource,
  SourceSyncResult,
  SyncError,
  SyncProgressCallback,
  ContactMatch,
} from './types.js';

const DEFAULT_OPTIONS: SyncOptions = {
  sources: ['linkedin', 'nexco'],
  dryRun: false,
};

const DUPLICATE_THRESHOLD = 0.75;

/**
 * Service for syncing contacts from multiple sources
 */
export class ContactSyncService {
  private db: DrizzleDB;
  private contactRepo: ContactRepository;

  constructor(db: DrizzleDB) {
    this.db = db;
    this.contactRepo = new ContactRepository(db);
  }

  /**
   * Sync contacts from provided inputs
   */
  async syncContacts(
    contacts: CreateContactInput[],
    options?: Partial<SyncOptions>,
    progressCallback?: SyncProgressCallback
  ): Promise<SyncResult> {
    const startTime = Date.now();
    const opts = { ...DEFAULT_OPTIONS, ...options };

    const result: SyncResult = {
      success: true,
      created: 0,
      updated: 0,
      skipped: 0,
      merged: 0,
      errors: [],
      durationMs: 0,
      bySource: {
        linkedin: this.createEmptySourceResult('linkedin'),
        nexco: this.createEmptySourceResult('nexco'),
        manual: this.createEmptySourceResult('manual'),
      },
    };

    // Filter by source if specified
    const filteredContacts = opts.sources
      ? contacts.filter((c) => opts.sources.includes(c.source as SyncSource))
      : contacts;

    // Apply limit if specified
    const limitedContacts = opts.limit
      ? filteredContacts.slice(0, opts.limit)
      : filteredContacts;

    // Get all existing contacts for deduplication
    const existingContacts = await this.contactRepo.findAll();

    for (let i = 0; i < limitedContacts.length; i++) {
      const contact = limitedContacts[i];
      const source = (contact.source as SyncSource) || 'manual';

      // Report progress
      if (progressCallback) {
        progressCallback({
          source,
          total: limitedContacts.length,
          processed: i,
          currentItem: contact.name,
        });
      }

      try {
        const syncAction = await this.processContact(
          contact,
          existingContacts,
          opts.dryRun ?? false
        );

        // Update result counters
        result.bySource[source].total++;
        result.bySource[source][syncAction]++;
        result[syncAction]++;

        // If we created a new contact, add it to existing for future deduplication
        if (syncAction === 'created' && !opts.dryRun) {
          const newContact = await this.contactRepo.findBySourceId(contact.source, contact.sourceId);
          if (newContact) {
            existingContacts.push(newContact);
          }
        }
      } catch (error) {
        const syncError: SyncError = {
          source,
          sourceId: contact.sourceId,
          message: error instanceof Error ? error.message : 'Unknown error',
          timestamp: new Date(),
        };
        result.errors.push(syncError);
        result.bySource[source].errors.push(syncError);
        result.success = false;
      }
    }

    // Final progress report
    if (progressCallback) {
      progressCallback({
        source: 'manual',
        total: limitedContacts.length,
        processed: limitedContacts.length,
      });
    }

    result.durationMs = Date.now() - startTime;
    return result;
  }

  /**
   * Process a single contact for sync
   */
  private async processContact(
    input: CreateContactInput,
    existingContacts: Contact[],
    dryRun: boolean
  ): Promise<'created' | 'updated' | 'skipped' | 'merged'> {
    // First check for exact source match
    const sourceMatch = existingContacts.find(
      (c) => c.source === input.source && c.sourceId === input.sourceId
    );

    if (sourceMatch) {
      // Check if there are meaningful updates
      if (this.hasChanges(sourceMatch, input)) {
        if (!dryRun) {
          await this.contactRepo.update(sourceMatch.id, this.extractUpdates(input));
        }
        return 'updated';
      }
      return 'skipped';
    }

    // Check for potential duplicates
    const duplicate = await this.findBestDuplicate(input, existingContacts);

    if (duplicate) {
      // Merge data from new source into existing contact
      if (!dryRun) {
        await this.mergeContact(duplicate.contactId, input);
      }
      return 'merged';
    }

    // Create new contact
    if (!dryRun) {
      await this.contactRepo.create(input);
    }
    return 'created';
  }

  /**
   * Find the best duplicate match for a contact
   */
  private async findBestDuplicate(
    input: CreateContactInput,
    existingContacts: Contact[]
  ): Promise<ContactMatch | null> {
    let bestMatch: ContactMatch | null = null;

    for (const existing of existingContacts) {
      // Check for LinkedIn ID match (strong indicator)
      if (input.linkedInId && existing.linkedInId && input.linkedInId === existing.linkedInId) {
        return {
          contactId: existing.id,
          matchScore: 1.0,
          matchType: 'source_id',
        };
      }

      // Check for email match (strong indicator)
      if (input.email && existing.email && input.email.toLowerCase() === existing.email.toLowerCase()) {
        return {
          contactId: existing.id,
          matchScore: 1.0,
          matchType: 'exact',
        };
      }

      // Calculate fuzzy similarity
      const similarity = calculateOverallSimilarity(
        {
          name: input.name,
          email: input.email,
          company: input.company,
          linkedInUrl: input.linkedInUrl,
        },
        {
          name: existing.name,
          email: existing.email,
          company: existing.company,
          linkedInUrl: existing.linkedInUrl,
        }
      );

      if (similarity >= DUPLICATE_THRESHOLD) {
        if (!bestMatch || similarity > bestMatch.matchScore) {
          bestMatch = {
            contactId: existing.id,
            matchScore: similarity,
            matchType: 'fuzzy',
          };
        }
      }
    }

    return bestMatch;
  }

  /**
   * Merge new contact data into existing contact
   */
  private async mergeContact(existingId: string, newInput: CreateContactInput): Promise<void> {
    const existing = await this.contactRepo.findById(existingId);
    if (!existing) return;

    // Create updates object with fields from new source that fill in gaps
    const updates: Partial<CreateContactInput> = {};

    // Fill in missing data
    if (!existing.email && newInput.email) updates.email = newInput.email;
    if (!existing.phone && newInput.phone) updates.phone = newInput.phone;
    if (!existing.company && newInput.company) updates.company = newInput.company;
    if (!existing.jobTitle && newInput.jobTitle) updates.jobTitle = newInput.jobTitle;
    if (!existing.location && newInput.location) updates.location = newInput.location;
    if (!existing.linkedInId && newInput.linkedInId) updates.linkedInId = newInput.linkedInId;
    if (!existing.linkedInUrl && newInput.linkedInUrl) updates.linkedInUrl = newInput.linkedInUrl;

    // Merge metadata
    if (newInput.metadata) {
      const existingMetadata = existing.metadata ?? {};
      updates.metadata = {
        ...existingMetadata,
        ...newInput.metadata,
        sources: [
          ...(existingMetadata.sources ?? [existing.source]),
          newInput.source,
        ],
      };
    }

    // Update last interaction if newer
    const newInteraction = newInput.lastInteractionAt?.getTime() ?? 0;
    const existingInteraction = existing.lastInteractionAt?.getTime() ?? 0;
    if (newInteraction > existingInteraction) {
      updates.lastInteractionAt = newInput.lastInteractionAt;
    }

    // Only update if there are changes
    if (Object.keys(updates).length > 0) {
      await this.contactRepo.update(existingId, updates);

      // Log contact event for merge
      await this.contactRepo.addEvent(existingId, {
        eventType: 'data_merged',
        eventDate: new Date(),
        description: `Merged data from ${newInput.source}`,
        rawData: {
          source: newInput.source,
          sourceId: newInput.sourceId,
        },
      });
    }
  }

  /**
   * Check if input has meaningful changes compared to existing contact
   */
  private hasChanges(existing: Contact, input: CreateContactInput): boolean {
    // Check for updates to any field
    if (input.email && input.email !== existing.email) return true;
    if (input.phone && input.phone !== existing.phone) return true;
    if (input.company && input.company !== existing.company) return true;
    if (input.jobTitle && input.jobTitle !== existing.jobTitle) return true;
    if (input.location && input.location !== existing.location) return true;
    if (input.linkedInUrl && input.linkedInUrl !== existing.linkedInUrl) return true;

    return false;
  }

  /**
   * Extract update fields from input
   */
  private extractUpdates(input: CreateContactInput): Partial<CreateContactInput> {
    const updates: Partial<CreateContactInput> = {};

    if (input.email) updates.email = input.email;
    if (input.phone) updates.phone = input.phone;
    if (input.company) updates.company = input.company;
    if (input.jobTitle) updates.jobTitle = input.jobTitle;
    if (input.location) updates.location = input.location;
    if (input.linkedInId) updates.linkedInId = input.linkedInId;
    if (input.linkedInUrl) updates.linkedInUrl = input.linkedInUrl;
    if (input.metadata) updates.metadata = input.metadata;
    if (input.lastInteractionAt) updates.lastInteractionAt = input.lastInteractionAt;

    return updates;
  }

  /**
   * Create empty source result
   */
  private createEmptySourceResult(source: SyncSource): SourceSyncResult {
    return {
      source,
      total: 0,
      created: 0,
      updated: 0,
      skipped: 0,
      merged: 0,
      errors: [],
    };
  }

  /**
   * Get sync statistics
   */
  async getSyncStats(): Promise<{
    totalContacts: number;
    bySource: Record<SyncSource, number>;
    lastSyncAt: Date | null;
  }> {
    const contacts = await this.contactRepo.findAll();

    const bySource: Record<SyncSource, number> = {
      linkedin: 0,
      nexco: 0,
      manual: 0,
    };

    let lastSyncAt: Date | null = null;

    for (const contact of contacts) {
      const source = contact.source as SyncSource;
      if (source in bySource) {
        bySource[source]++;
      }

      if (contact.updatedAt && (!lastSyncAt || contact.updatedAt > lastSyncAt)) {
        lastSyncAt = contact.updatedAt;
      }
    }

    return {
      totalContacts: contacts.length,
      bySource,
      lastSyncAt,
    };
  }
}
