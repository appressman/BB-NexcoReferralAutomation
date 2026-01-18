import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { ErrorHandler, errorHandler } from '../../../src/utils/error-handler.js';
import { AppError, ValidationError, ConfigurationError } from '../../../src/utils/errors.js';

// Mock the logger module
vi.mock('../../../src/utils/logger.js', () => ({
  logger: {
    child: vi.fn(() => ({
      info: vi.fn(),
      warn: vi.fn(),
      error: vi.fn(),
      fatal: vi.fn(),
      debug: vi.fn(),
    })),
  },
  createLogger: vi.fn(() => ({
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    fatal: vi.fn(),
    debug: vi.fn(),
  })),
}));

describe('ErrorHandler', () => {
  describe('constructor', () => {
    it('should create with default options', () => {
      const handler = new ErrorHandler();
      expect(handler).toBeInstanceOf(ErrorHandler);
    });

    it('should accept custom options', () => {
      const handler = new ErrorHandler({ exitOnCritical: false });
      expect(handler).toBeInstanceOf(ErrorHandler);
    });
  });

  describe('handle', () => {
    let handler: ErrorHandler;

    beforeEach(() => {
      handler = new ErrorHandler({ exitOnCritical: false });
    });

    it('should handle operational errors gracefully', () => {
      const error = new ValidationError('Invalid input');

      // Should not throw
      expect(() => handler.handle(error)).not.toThrow();
    });

    it('should handle non-operational errors', () => {
      const error = new ConfigurationError('Missing config');

      // Should not throw (exitOnCritical is false)
      expect(() => handler.handle(error)).not.toThrow();
    });

    it('should handle regular Error objects', () => {
      const error = new Error('Regular error');

      // Should not throw
      expect(() => handler.handle(error)).not.toThrow();
    });

    it('should handle string errors', () => {
      expect(() => handler.handle('string error')).not.toThrow();
    });

    it('should handle null/undefined', () => {
      expect(() => handler.handle(null)).not.toThrow();
      expect(() => handler.handle(undefined)).not.toThrow();
    });

    it('should accept context parameter', () => {
      const error = new ValidationError('Invalid');

      expect(() => handler.handle(error, 'user-registration')).not.toThrow();
    });

    it('should work without context', () => {
      const error = new AppError('Test error');

      expect(() => handler.handle(error)).not.toThrow();
    });
  });

  describe('wrapAsync', () => {
    let handler: ErrorHandler;

    beforeEach(() => {
      handler = new ErrorHandler({ exitOnCritical: false });
    });

    it('should pass through successful results', async () => {
      const fn = async (x: number) => x * 2;
      const wrapped = handler.wrapAsync(fn);

      const result = await wrapped(5);
      expect(result).toBe(10);
    });

    it('should handle errors and re-throw', async () => {
      const fn = async () => {
        throw new ValidationError('Invalid');
      };
      const wrapped = handler.wrapAsync(fn, 'test-context');

      await expect(wrapped()).rejects.toThrow(ValidationError);
    });

    it('should preserve function arguments', async () => {
      const fn = async (a: string, b: number) => `${a}-${b}`;
      const wrapped = handler.wrapAsync(fn);

      const result = await wrapped('hello', 42);
      expect(result).toBe('hello-42');
    });

    it('should use provided context', async () => {
      const fn = async () => {
        throw new Error('Test error');
      };
      const wrapped = handler.wrapAsync(fn, 'custom-context');

      await expect(wrapped()).rejects.toThrow();
    });

    it('should handle non-Error throws', async () => {
      const fn = async () => {
        throw 'string error';
      };
      const wrapped = handler.wrapAsync(fn);

      await expect(wrapped()).rejects.toBe('string error');
    });
  });

  describe('setupGlobalHandlers', () => {
    let handler: ErrorHandler;
    let processOnSpy: ReturnType<typeof vi.spyOn>;

    beforeEach(() => {
      handler = new ErrorHandler({ exitOnCritical: false });
      processOnSpy = vi.spyOn(process, 'on');
    });

    afterEach(() => {
      processOnSpy.mockRestore();
    });

    it('should register uncaughtException handler', () => {
      handler.setupGlobalHandlers();

      expect(processOnSpy).toHaveBeenCalledWith('uncaughtException', expect.any(Function));
    });

    it('should register unhandledRejection handler', () => {
      handler.setupGlobalHandlers();

      expect(processOnSpy).toHaveBeenCalledWith('unhandledRejection', expect.any(Function));
    });

    it('should register SIGTERM handler', () => {
      handler.setupGlobalHandlers();

      expect(processOnSpy).toHaveBeenCalledWith('SIGTERM', expect.any(Function));
    });

    it('should register SIGINT handler', () => {
      handler.setupGlobalHandlers();

      expect(processOnSpy).toHaveBeenCalledWith('SIGINT', expect.any(Function));
    });

    it('should register all four handlers', () => {
      handler.setupGlobalHandlers();

      const registeredEvents = processOnSpy.mock.calls.map(call => call[0]);
      expect(registeredEvents).toContain('uncaughtException');
      expect(registeredEvents).toContain('unhandledRejection');
      expect(registeredEvents).toContain('SIGTERM');
      expect(registeredEvents).toContain('SIGINT');
    });
  });
});

describe('errorHandler (default instance)', () => {
  it('should be an ErrorHandler instance', () => {
    expect(errorHandler).toBeInstanceOf(ErrorHandler);
  });

  it('should have exitOnCritical set to false', () => {
    // We can test this by handling a critical error and ensuring it doesn't exit
    const error = new ConfigurationError('Critical');
    expect(() => errorHandler.handle(error)).not.toThrow();
  });

  it('should expose handle method', () => {
    expect(typeof errorHandler.handle).toBe('function');
  });

  it('should expose wrapAsync method', () => {
    expect(typeof errorHandler.wrapAsync).toBe('function');
  });

  it('should expose setupGlobalHandlers method', () => {
    expect(typeof errorHandler.setupGlobalHandlers).toBe('function');
  });
});
