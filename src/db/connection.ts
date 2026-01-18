/**
 * Database connection utilities
 */

import Database from 'better-sqlite3';
import { drizzle, BetterSQLite3Database } from 'drizzle-orm/better-sqlite3';
import { env, isTest } from '../config/env.js';
import * as schema from './schema/index.js';
import { mkdirSync, existsSync } from 'fs';
import { dirname } from 'path';

export type DrizzleDB = BetterSQLite3Database<typeof schema>;

let dbInstance: DrizzleDB | null = null;

/**
 * Create a new database connection
 */
export function createDatabase(url?: string): DrizzleDB {
  const dbUrl = url ?? env.DATABASE_URL;

  // Ensure directory exists for file-based databases
  if (dbUrl !== ':memory:' && !existsSync(dirname(dbUrl))) {
    mkdirSync(dirname(dbUrl), { recursive: true });
  }

  const sqlite = new Database(dbUrl);
  sqlite.pragma('journal_mode = WAL');
  sqlite.pragma('foreign_keys = ON');

  return drizzle(sqlite, { schema });
}

/**
 * Create a test database (in-memory)
 */
export function createTestDatabase(): DrizzleDB {
  const sqlite = new Database(':memory:');
  sqlite.pragma('foreign_keys = ON');
  return drizzle(sqlite, { schema });
}

/**
 * Get or create the singleton database instance
 */
export function getDatabase(): DrizzleDB {
  if (!dbInstance) {
    dbInstance = isTest() ? createTestDatabase() : createDatabase();
  }
  return dbInstance;
}

/**
 * Close the database connection
 */
export function closeDatabase(): void {
  if (dbInstance) {
    // Get the underlying SQLite instance and close it
    const sqliteDb = (dbInstance as unknown as { $client: Database.Database }).$client;
    if (sqliteDb && typeof sqliteDb.close === 'function') {
      sqliteDb.close();
    }
    dbInstance = null;
  }
}

/**
 * Reset the database instance (useful for tests)
 */
export function resetDatabaseInstance(): void {
  dbInstance = null;
}
