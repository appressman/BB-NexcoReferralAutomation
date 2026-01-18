/**
 * Contact sync service types
 */

export type SyncSource = 'linkedin' | 'nexco' | 'manual';

export interface SyncOptions {
  /** Sources to sync from */
  sources: SyncSource[];
  /** Only sync contacts modified after this date */
  sinceDate?: Date;
  /** Maximum contacts to sync per source */
  limit?: number;
  /** Whether to do a dry run (no actual updates) */
  dryRun?: boolean;
}

export interface SyncResult {
  /** Whether sync completed successfully */
  success: boolean;
  /** Number of new contacts created */
  created: number;
  /** Number of existing contacts updated */
  updated: number;
  /** Number of contacts skipped (no changes) */
  skipped: number;
  /** Number of contacts merged (deduplicated) */
  merged: number;
  /** Errors encountered during sync */
  errors: SyncError[];
  /** Sync duration in milliseconds */
  durationMs: number;
  /** Breakdown by source */
  bySource: Record<SyncSource, SourceSyncResult>;
}

export interface SourceSyncResult {
  source: SyncSource;
  total: number;
  created: number;
  updated: number;
  skipped: number;
  merged: number;
  errors: SyncError[];
}

export interface SyncError {
  source: SyncSource;
  contactId?: string;
  sourceId?: string;
  message: string;
  timestamp: Date;
}

export interface SyncProgress {
  source: SyncSource;
  total: number;
  processed: number;
  currentItem?: string;
}

export type SyncProgressCallback = (progress: SyncProgress) => void;

export interface ContactMatch {
  contactId: string;
  matchScore: number;
  matchType: 'exact' | 'fuzzy' | 'source_id';
}
