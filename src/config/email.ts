/**
 * Email configuration
 */

export interface EmailConfig {
  RESEND_API_KEY: string;
  EMAIL_FROM: string;
  EMAIL_TO: string;
  EMAIL_ENABLED: boolean;
}

function getEnvVar(key: string, defaultValue?: string): string | undefined {
  return process.env[key] ?? defaultValue;
}

function getEnvBool(key: string, defaultValue: boolean): boolean {
  const value = process.env[key];
  if (value === undefined) return defaultValue;
  return value.toLowerCase() === 'true' || value === '1';
}

export function loadEmailConfig(): EmailConfig {
  return {
    RESEND_API_KEY: getEnvVar('RESEND_API_KEY', '') ?? '',
    EMAIL_FROM: getEnvVar('EMAIL_FROM', 'noreply@example.com') ?? 'noreply@example.com',
    EMAIL_TO: getEnvVar('EMAIL_TO', '') ?? '',
    EMAIL_ENABLED: getEnvBool('EMAIL_ENABLED', false),
  };
}

export const emailConfig = loadEmailConfig();

/**
 * Validate that email configuration is complete
 */
export function validateEmailConfig(): boolean {
  const config = loadEmailConfig();

  if (!config.RESEND_API_KEY) {
    return false;
  }

  if (!config.EMAIL_FROM) {
    return false;
  }

  if (!config.EMAIL_TO) {
    return false;
  }

  return true;
}

/**
 * Check if email is enabled and properly configured
 */
export function isEmailReady(): boolean {
  const config = loadEmailConfig();
  return config.EMAIL_ENABLED && validateEmailConfig();
}
