/**
 * Custom error classes for the application
 */

/**
 * Base application error
 */
export class AppError extends Error {
  public readonly code: string;
  public readonly statusCode: number;
  public readonly isOperational: boolean;

  constructor(
    message: string,
    options: {
      code?: string;
      statusCode?: number;
      isOperational?: boolean;
      cause?: Error;
    } = {}
  ) {
    super(message, { cause: options.cause });
    this.name = this.constructor.name;
    this.code = options.code ?? 'APP_ERROR';
    this.statusCode = options.statusCode ?? 500;
    this.isOperational = options.isOperational ?? true;

    // Capture stack trace
    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * Validation error (400)
 */
export class ValidationError extends AppError {
  constructor(message: string, cause?: Error) {
    super(message, {
      code: 'VALIDATION_ERROR',
      statusCode: 400,
      isOperational: true,
      cause,
    });
  }
}

/**
 * Not found error (404)
 */
export class NotFoundError extends AppError {
  constructor(message: string, cause?: Error) {
    super(message, {
      code: 'NOT_FOUND',
      statusCode: 404,
      isOperational: true,
      cause,
    });
  }
}

/**
 * Database error (500)
 */
export class DatabaseError extends AppError {
  constructor(message: string, cause?: Error) {
    super(message, {
      code: 'DATABASE_ERROR',
      statusCode: 500,
      isOperational: true,
      cause,
    });
  }
}

/**
 * Scraper error (500)
 */
export class ScraperError extends AppError {
  constructor(message: string, cause?: Error) {
    super(message, {
      code: 'SCRAPER_ERROR',
      statusCode: 500,
      isOperational: true,
      cause,
    });
  }
}

/**
 * Rate limit error (429)
 */
export class RateLimitError extends AppError {
  public readonly retryAfter?: number;

  constructor(message: string, retryAfter?: number, cause?: Error) {
    super(message, {
      code: 'RATE_LIMIT_ERROR',
      statusCode: 429,
      isOperational: true,
      cause,
    });
    this.retryAfter = retryAfter;
  }
}

/**
 * Configuration error (500)
 */
export class ConfigurationError extends AppError {
  constructor(message: string, cause?: Error) {
    super(message, {
      code: 'CONFIGURATION_ERROR',
      statusCode: 500,
      isOperational: false, // Configuration errors are programming errors
      cause,
    });
  }
}

/**
 * Authentication error (401)
 */
export class AuthenticationError extends AppError {
  constructor(message: string, cause?: Error) {
    super(message, {
      code: 'AUTHENTICATION_ERROR',
      statusCode: 401,
      isOperational: true,
      cause,
    });
  }
}

/**
 * Authorization error (403)
 */
export class AuthorizationError extends AppError {
  constructor(message: string, cause?: Error) {
    super(message, {
      code: 'AUTHORIZATION_ERROR',
      statusCode: 403,
      isOperational: true,
      cause,
    });
  }
}

/**
 * Check if an error is operational (expected, can be handled gracefully)
 */
export function isOperationalError(error: unknown): boolean {
  if (error instanceof AppError) {
    return error.isOperational;
  }
  return false;
}

/**
 * Format error for logging or API response
 */
export function formatError(error: unknown): {
  name: string;
  message: string;
  code?: string;
  statusCode?: number;
  stack?: string;
} {
  if (error instanceof AppError) {
    return {
      name: error.name,
      message: error.message,
      code: error.code,
      statusCode: error.statusCode,
      stack: error.stack,
    };
  }

  if (error instanceof Error) {
    return {
      name: error.name,
      message: error.message,
      stack: error.stack,
    };
  }

  return {
    name: 'UnknownError',
    message: String(error),
  };
}

/**
 * Wrap an async function with error handling
 */
export function wrapAsync<T extends (...args: any[]) => Promise<any>>(
  fn: T
): T {
  return (async (...args: Parameters<T>) => {
    try {
      return await fn(...args);
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError(
        error instanceof Error ? error.message : 'Unknown error',
        { cause: error instanceof Error ? error : undefined }
      );
    }
  }) as T;
}
