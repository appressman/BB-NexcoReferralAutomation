/**
 * Global error handler
 */

import { logger, createLogger } from './logger.js';
import { isOperationalError, formatError, AppError } from './errors.js';

const errorLogger = createLogger('error-handler');

/**
 * Error handling options
 */
export interface ErrorHandlerOptions {
  exitOnCritical?: boolean;
}

/**
 * Global error handler
 */
export class ErrorHandler {
  private options: ErrorHandlerOptions;

  constructor(options: ErrorHandlerOptions = {}) {
    this.options = {
      exitOnCritical: true,
      ...options,
    };
  }

  /**
   * Handle an error
   */
  handle(error: unknown, context?: string): void {
    const formattedError = formatError(error);
    const contextInfo = context ? { context } : {};

    if (isOperationalError(error)) {
      // Operational errors are expected, log and continue
      errorLogger.warn(
        { ...formattedError, ...contextInfo },
        `Operational error: ${formattedError.message}`
      );
    } else {
      // Programming errors or unexpected errors
      errorLogger.error(
        { ...formattedError, ...contextInfo },
        `Critical error: ${formattedError.message}`
      );

      if (this.options.exitOnCritical) {
        this.handleCriticalError(error);
      }
    }
  }

  /**
   * Handle critical (non-operational) errors
   */
  private handleCriticalError(error: unknown): void {
    errorLogger.fatal(formatError(error), 'Application encountered a critical error');

    // In production, we might want to:
    // - Send alert to monitoring system
    // - Attempt graceful shutdown
    // - Exit process

    // For now, just log the error
    // In a real application, you'd want to:
    // process.exit(1);
  }

  /**
   * Create an async error wrapper
   */
  wrapAsync<T extends (...args: any[]) => Promise<any>>(fn: T, context?: string): T {
    return (async (...args: Parameters<T>) => {
      try {
        return await fn(...args);
      } catch (error) {
        this.handle(error, context);
        throw error;
      }
    }) as T;
  }

  /**
   * Setup global error handlers
   */
  setupGlobalHandlers(): void {
    // Handle uncaught exceptions
    process.on('uncaughtException', (error: Error) => {
      errorLogger.fatal({ error: formatError(error) }, 'Uncaught exception');
      // In production: process.exit(1);
    });

    // Handle unhandled promise rejections
    process.on('unhandledRejection', (reason: unknown) => {
      errorLogger.error(
        { reason: reason instanceof Error ? formatError(reason) : String(reason) },
        'Unhandled promise rejection'
      );
    });

    // Handle SIGTERM
    process.on('SIGTERM', () => {
      errorLogger.info('SIGTERM received, shutting down gracefully');
      // Perform cleanup
    });

    // Handle SIGINT (Ctrl+C)
    process.on('SIGINT', () => {
      errorLogger.info('SIGINT received, shutting down gracefully');
      // Perform cleanup
    });
  }
}

/**
 * Default error handler instance
 */
export const errorHandler = new ErrorHandler({ exitOnCritical: false });

export default errorHandler;
