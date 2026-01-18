import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { logger, createLogger, createChildLogger, type LogLevel } from '../../../src/utils/logger.js';

describe('Logger', () => {
  describe('logger', () => {
    it('should be a valid pino logger', () => {
      expect(logger).toBeDefined();
      expect(typeof logger.info).toBe('function');
      expect(typeof logger.error).toBe('function');
      expect(typeof logger.warn).toBe('function');
      expect(typeof logger.debug).toBe('function');
    });

    it('should have standard log methods', () => {
      const methods: LogLevel[] = ['fatal', 'error', 'warn', 'info', 'debug', 'trace'];
      for (const method of methods) {
        expect(typeof logger[method]).toBe('function');
      }
    });
  });

  describe('createLogger', () => {
    it('should create a named child logger', () => {
      const namedLogger = createLogger('test-module');
      expect(namedLogger).toBeDefined();
      expect(typeof namedLogger.info).toBe('function');
    });

    it('should create different loggers for different names', () => {
      const logger1 = createLogger('module-a');
      const logger2 = createLogger('module-b');
      expect(logger1).not.toBe(logger2);
    });

    it('should be able to log messages', () => {
      const namedLogger = createLogger('test');
      // Should not throw
      expect(() => {
        namedLogger.info('test message');
        namedLogger.info({ key: 'value' }, 'test with object');
      }).not.toThrow();
    });
  });

  describe('createChildLogger', () => {
    it('should create a child logger with context', () => {
      const parentLogger = createLogger('parent');
      const childLogger = createChildLogger(parentLogger, { requestId: '123' });
      expect(childLogger).toBeDefined();
      expect(typeof childLogger.info).toBe('function');
    });

    it('should create different child loggers for different contexts', () => {
      const parentLogger = createLogger('parent');
      const child1 = createChildLogger(parentLogger, { requestId: '123' });
      const child2 = createChildLogger(parentLogger, { requestId: '456' });
      expect(child1).not.toBe(child2);
    });

    it('should be able to log messages with context', () => {
      const parentLogger = createLogger('parent');
      const childLogger = createChildLogger(parentLogger, { userId: 'user-1' });
      // Should not throw
      expect(() => {
        childLogger.info('operation completed');
        childLogger.error({ error: 'something failed' }, 'operation failed');
      }).not.toThrow();
    });
  });

  describe('LogLevel type', () => {
    it('should include all standard log levels', () => {
      const levels: LogLevel[] = ['fatal', 'error', 'warn', 'info', 'debug', 'trace'];
      // Type check passes if this compiles
      expect(levels).toHaveLength(6);
    });
  });
});
