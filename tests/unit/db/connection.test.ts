import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { sql } from 'drizzle-orm';
import {
  createTestDatabase,
  createDatabase,
  resetDatabaseInstance,
  type DrizzleDB,
} from '../../../src/db/connection.js';

describe('database connection', () => {
  let db: DrizzleDB;

  beforeEach(() => {
    resetDatabaseInstance();
  });

  afterEach(() => {
    resetDatabaseInstance();
  });

  describe('createTestDatabase', () => {
    it('should create an in-memory database', () => {
      db = createTestDatabase();
      expect(db).toBeDefined();
    });

    it('should be able to execute simple queries', () => {
      db = createTestDatabase();
      const result = db.run(sql`SELECT 1 as value`);
      expect(result).toBeDefined();
    });

    it('should have foreign keys enabled', () => {
      db = createTestDatabase();
      const result = db.get<{ foreign_keys: number }>(sql`PRAGMA foreign_keys`);
      expect(result?.foreign_keys).toBe(1);
    });
  });

  describe('createDatabase', () => {
    it('should create a database at specified path', () => {
      const testPath = ':memory:';
      db = createDatabase(testPath);
      expect(db).toBeDefined();
    });

    it('should be able to execute queries', () => {
      db = createDatabase(':memory:');
      const result = db.run(sql`SELECT 1 + 1 as sum`);
      expect(result).toBeDefined();
    });
  });
});
