/**
 * Logger configuration
 * Uses pino for structured logging
 */

import pino, { type Logger } from 'pino';
import { isProduction, isTest } from '../config/env.js';

const LOG_LEVEL = process.env['LOG_LEVEL'] ?? 'info';

/**
 * Create base logger configuration
 */
function createLoggerConfig(): pino.LoggerOptions {
  const baseConfig: pino.LoggerOptions = {
    level: isTest() ? 'silent' : LOG_LEVEL,
    timestamp: pino.stdTimeFunctions.isoTime,
  };

  if (!isProduction() && !isTest()) {
    // Pretty print in development
    return {
      ...baseConfig,
      transport: {
        target: 'pino-pretty',
        options: {
          colorize: true,
          translateTime: 'SYS:standard',
          ignore: 'pid,hostname',
        },
      },
    };
  }

  return baseConfig;
}

/**
 * Default logger instance
 */
export const logger: Logger = pino(createLoggerConfig());

/**
 * Create a named logger
 */
export function createLogger(name: string): Logger {
  return logger.child({ name });
}

/**
 * Create a child logger with context
 */
export function createChildLogger(parent: Logger, context: object): Logger {
  return parent.child(context);
}

/**
 * Log levels
 */
export type LogLevel = 'fatal' | 'error' | 'warn' | 'info' | 'debug' | 'trace';

export default logger;
