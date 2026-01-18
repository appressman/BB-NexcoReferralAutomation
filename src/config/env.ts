/**
 * Environment configuration
 */

import { config } from 'dotenv';

// Load environment variables
config();

export type NodeEnv = 'development' | 'production' | 'test';

export interface EnvConfig {
  DATABASE_URL: string;
  NODE_ENV: NodeEnv;
  LOG_LEVEL: string;
}

function getEnvVar(key: string, defaultValue?: string): string {
  const value = process.env[key] ?? defaultValue;
  if (value === undefined) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

function getNodeEnv(): NodeEnv {
  const env = process.env['NODE_ENV'] ?? 'development';
  if (env !== 'development' && env !== 'production' && env !== 'test') {
    throw new Error(`Invalid NODE_ENV: ${env}. Must be development, production, or test.`);
  }
  return env;
}

export function loadEnvConfig(): EnvConfig {
  return {
    DATABASE_URL: getEnvVar('DATABASE_URL', './data/referrals.db'),
    NODE_ENV: getNodeEnv(),
    LOG_LEVEL: getEnvVar('LOG_LEVEL', 'info'),
  };
}

export const env = loadEnvConfig();

export function isProduction(): boolean {
  return env.NODE_ENV === 'production';
}

export function isDevelopment(): boolean {
  return env.NODE_ENV === 'development';
}

export function isTest(): boolean {
  return env.NODE_ENV === 'test';
}
