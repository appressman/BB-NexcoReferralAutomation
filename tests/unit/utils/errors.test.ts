import { describe, it, expect } from 'vitest';
import {
  AppError,
  ValidationError,
  NotFoundError,
  DatabaseError,
  ScraperError,
  RateLimitError,
  ConfigurationError,
  AuthenticationError,
  AuthorizationError,
  isOperationalError,
  formatError,
  wrapAsync,
} from '../../../src/utils/errors.js';

describe('AppError', () => {
  it('should create an error with default values', () => {
    const error = new AppError('Something went wrong');
    expect(error.message).toBe('Something went wrong');
    expect(error.code).toBe('APP_ERROR');
    expect(error.statusCode).toBe(500);
    expect(error.isOperational).toBe(true);
    expect(error.name).toBe('AppError');
  });

  it('should accept custom options', () => {
    const error = new AppError('Custom error', {
      code: 'CUSTOM_CODE',
      statusCode: 418,
      isOperational: false,
    });
    expect(error.code).toBe('CUSTOM_CODE');
    expect(error.statusCode).toBe(418);
    expect(error.isOperational).toBe(false);
  });

  it('should capture cause', () => {
    const cause = new Error('Original error');
    const error = new AppError('Wrapped error', { cause });
    expect(error.cause).toBe(cause);
  });

  it('should have stack trace', () => {
    const error = new AppError('Error with stack');
    expect(error.stack).toBeDefined();
    expect(error.stack).toContain('AppError');
  });
});

describe('ValidationError', () => {
  it('should create with correct defaults', () => {
    const error = new ValidationError('Invalid input');
    expect(error.message).toBe('Invalid input');
    expect(error.code).toBe('VALIDATION_ERROR');
    expect(error.statusCode).toBe(400);
    expect(error.isOperational).toBe(true);
    expect(error.name).toBe('ValidationError');
  });

  it('should capture cause', () => {
    const cause = new Error('Parse error');
    const error = new ValidationError('Invalid JSON', cause);
    expect(error.cause).toBe(cause);
  });
});

describe('NotFoundError', () => {
  it('should create with correct defaults', () => {
    const error = new NotFoundError('Resource not found');
    expect(error.message).toBe('Resource not found');
    expect(error.code).toBe('NOT_FOUND');
    expect(error.statusCode).toBe(404);
    expect(error.isOperational).toBe(true);
    expect(error.name).toBe('NotFoundError');
  });
});

describe('DatabaseError', () => {
  it('should create with correct defaults', () => {
    const error = new DatabaseError('Connection failed');
    expect(error.message).toBe('Connection failed');
    expect(error.code).toBe('DATABASE_ERROR');
    expect(error.statusCode).toBe(500);
    expect(error.isOperational).toBe(true);
    expect(error.name).toBe('DatabaseError');
  });
});

describe('ScraperError', () => {
  it('should create with correct defaults', () => {
    const error = new ScraperError('Failed to scrape');
    expect(error.message).toBe('Failed to scrape');
    expect(error.code).toBe('SCRAPER_ERROR');
    expect(error.statusCode).toBe(500);
    expect(error.isOperational).toBe(true);
    expect(error.name).toBe('ScraperError');
  });
});

describe('RateLimitError', () => {
  it('should create with correct defaults', () => {
    const error = new RateLimitError('Too many requests');
    expect(error.message).toBe('Too many requests');
    expect(error.code).toBe('RATE_LIMIT_ERROR');
    expect(error.statusCode).toBe(429);
    expect(error.isOperational).toBe(true);
    expect(error.name).toBe('RateLimitError');
  });

  it('should store retryAfter', () => {
    const error = new RateLimitError('Too many requests', 60);
    expect(error.retryAfter).toBe(60);
  });

  it('should work without retryAfter', () => {
    const error = new RateLimitError('Rate limited');
    expect(error.retryAfter).toBeUndefined();
  });
});

describe('ConfigurationError', () => {
  it('should create with correct defaults', () => {
    const error = new ConfigurationError('Missing API key');
    expect(error.message).toBe('Missing API key');
    expect(error.code).toBe('CONFIGURATION_ERROR');
    expect(error.statusCode).toBe(500);
    expect(error.isOperational).toBe(false); // Configuration errors are NOT operational
    expect(error.name).toBe('ConfigurationError');
  });
});

describe('AuthenticationError', () => {
  it('should create with correct defaults', () => {
    const error = new AuthenticationError('Invalid token');
    expect(error.message).toBe('Invalid token');
    expect(error.code).toBe('AUTHENTICATION_ERROR');
    expect(error.statusCode).toBe(401);
    expect(error.isOperational).toBe(true);
    expect(error.name).toBe('AuthenticationError');
  });
});

describe('AuthorizationError', () => {
  it('should create with correct defaults', () => {
    const error = new AuthorizationError('Access denied');
    expect(error.message).toBe('Access denied');
    expect(error.code).toBe('AUTHORIZATION_ERROR');
    expect(error.statusCode).toBe(403);
    expect(error.isOperational).toBe(true);
    expect(error.name).toBe('AuthorizationError');
  });
});

describe('isOperationalError', () => {
  it('should return true for operational AppErrors', () => {
    const error = new AppError('Operational', { isOperational: true });
    expect(isOperationalError(error)).toBe(true);
  });

  it('should return false for non-operational AppErrors', () => {
    const error = new AppError('Critical', { isOperational: false });
    expect(isOperationalError(error)).toBe(false);
  });

  it('should return true for ValidationError', () => {
    expect(isOperationalError(new ValidationError('Invalid'))).toBe(true);
  });

  it('should return false for ConfigurationError', () => {
    expect(isOperationalError(new ConfigurationError('Missing config'))).toBe(false);
  });

  it('should return false for regular Error', () => {
    expect(isOperationalError(new Error('Regular error'))).toBe(false);
  });

  it('should return false for non-Error objects', () => {
    expect(isOperationalError('string error')).toBe(false);
    expect(isOperationalError({ message: 'object' })).toBe(false);
    expect(isOperationalError(null)).toBe(false);
    expect(isOperationalError(undefined)).toBe(false);
  });
});

describe('formatError', () => {
  it('should format AppError with all properties', () => {
    const error = new AppError('Test error', {
      code: 'TEST_CODE',
      statusCode: 400,
    });
    const formatted = formatError(error);

    expect(formatted.name).toBe('AppError');
    expect(formatted.message).toBe('Test error');
    expect(formatted.code).toBe('TEST_CODE');
    expect(formatted.statusCode).toBe(400);
    expect(formatted.stack).toBeDefined();
  });

  it('should format regular Error', () => {
    const error = new Error('Regular error');
    const formatted = formatError(error);

    expect(formatted.name).toBe('Error');
    expect(formatted.message).toBe('Regular error');
    expect(formatted.code).toBeUndefined();
    expect(formatted.statusCode).toBeUndefined();
    expect(formatted.stack).toBeDefined();
  });

  it('should format ValidationError', () => {
    const error = new ValidationError('Invalid input');
    const formatted = formatError(error);

    expect(formatted.name).toBe('ValidationError');
    expect(formatted.code).toBe('VALIDATION_ERROR');
    expect(formatted.statusCode).toBe(400);
  });

  it('should format string errors', () => {
    const formatted = formatError('String error message');
    expect(formatted.name).toBe('UnknownError');
    expect(formatted.message).toBe('String error message');
  });

  it('should format null/undefined', () => {
    expect(formatError(null).message).toBe('null');
    expect(formatError(undefined).message).toBe('undefined');
  });

  it('should format objects', () => {
    const formatted = formatError({ foo: 'bar' });
    expect(formatted.name).toBe('UnknownError');
    expect(formatted.message).toBe('[object Object]');
  });
});

describe('wrapAsync', () => {
  it('should pass through successful results', async () => {
    const fn = async (x: number) => x * 2;
    const wrapped = wrapAsync(fn);
    const result = await wrapped(5);
    expect(result).toBe(10);
  });

  it('should re-throw AppErrors unchanged', async () => {
    const appError = new ValidationError('Invalid');
    const fn = async () => {
      throw appError;
    };
    const wrapped = wrapAsync(fn);

    await expect(wrapped()).rejects.toBe(appError);
  });

  it('should wrap regular Errors in AppError', async () => {
    const fn = async () => {
      throw new Error('Regular error');
    };
    const wrapped = wrapAsync(fn);

    await expect(wrapped()).rejects.toBeInstanceOf(AppError);
    await expect(wrapped()).rejects.toMatchObject({
      message: 'Regular error',
    });
  });

  it('should wrap string throws in AppError', async () => {
    const fn = async () => {
      throw 'string error';
    };
    const wrapped = wrapAsync(fn);

    await expect(wrapped()).rejects.toBeInstanceOf(AppError);
    await expect(wrapped()).rejects.toMatchObject({
      message: 'Unknown error',
    });
  });

  it('should preserve function arguments', async () => {
    const fn = async (a: string, b: number) => `${a}-${b}`;
    const wrapped = wrapAsync(fn);
    const result = await wrapped('test', 42);
    expect(result).toBe('test-42');
  });

  it('should set cause for wrapped errors', async () => {
    const originalError = new Error('Original');
    const fn = async () => {
      throw originalError;
    };
    const wrapped = wrapAsync(fn);

    try {
      await wrapped();
    } catch (error) {
      expect(error).toBeInstanceOf(AppError);
      expect((error as AppError).cause).toBe(originalError);
    }
  });
});
