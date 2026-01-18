/**
 * Final verification tests for module exports
 * Ensures all components are properly exported and accessible
 */

import { describe, it, expect } from 'vitest';

describe('Module Exports Verification', () => {
  describe('Main Application', () => {
    it('should export Application class', async () => {
      const { Application } = await import('../../src/app.js');
      expect(Application).toBeDefined();
      expect(typeof Application).toBe('function');
    });

    it('should export container functions', async () => {
      const { createContainer, destroyContainer } = await import('../../src/container.js');
      expect(createContainer).toBeDefined();
      expect(destroyContainer).toBeDefined();
      expect(typeof createContainer).toBe('function');
      expect(typeof destroyContainer).toBe('function');
    });
  });

  describe('Domain Layer', () => {
    it('should export member types and repository', async () => {
      const { MemberRepository } = await import('../../src/domain/member/repository.js');
      expect(MemberRepository).toBeDefined();
    });

    it('should export contact types and repository', async () => {
      const { ContactRepository } = await import('../../src/domain/contact/repository.js');
      expect(ContactRepository).toBeDefined();
    });

    it('should export tracking types and repository', async () => {
      const { TrackingRepository } = await import('../../src/domain/tracking/repository.js');
      expect(TrackingRepository).toBeDefined();
    });

    it('should export validation functions', async () => {
      const { validateMember, validateReferralCriteria, isValidTriggerType } = await import(
        '../../src/domain/member/validation.js'
      );
      expect(validateMember).toBeDefined();
      expect(validateReferralCriteria).toBeDefined();
      expect(isValidTriggerType).toBeDefined();
    });
  });

  describe('Database Layer', () => {
    it('should export database connection', async () => {
      const { createDatabase } = await import('../../src/db/connection.js');
      expect(createDatabase).toBeDefined();
    });

    it('should export member schema', async () => {
      const schema = await import('../../src/db/schema/members.js');
      expect(schema.members).toBeDefined();
      expect(schema.referralCriteria).toBeDefined();
      expect(schema.triggerDefinitions).toBeDefined();
    });

    it('should export contact schema', async () => {
      const schema = await import('../../src/db/schema/contacts.js');
      expect(schema.contacts).toBeDefined();
      expect(schema.contactEvents).toBeDefined();
    });

    it('should export tracking schema', async () => {
      const schema = await import('../../src/db/schema/tracking.js');
      expect(schema.referralTracking).toBeDefined();
    });
  });

  describe('Services Layer', () => {
    it('should export trigger detection services', async () => {
      const { JobChangeDetector } = await import(
        '../../src/services/triggers/job-change-detector.js'
      );
      const { EventMatcher } = await import('../../src/services/triggers/event-matcher.js');
      const { SourceCorrelator } = await import(
        '../../src/services/triggers/source-correlator.js'
      );

      expect(JobChangeDetector).toBeDefined();
      expect(EventMatcher).toBeDefined();
      expect(SourceCorrelator).toBeDefined();
    });

    it('should export alert services', async () => {
      const { OpportunityGenerator } = await import(
        '../../src/services/alerts/opportunity-generator.js'
      );
      const { AlertFormatter } = await import('../../src/services/alerts/alert-formatter.js');
      const { AlertBuilder } = await import('../../src/services/alerts/alert-builder.js');

      expect(OpportunityGenerator).toBeDefined();
      expect(AlertFormatter).toBeDefined();
      expect(AlertBuilder).toBeDefined();
    });

    it('should export notification services', async () => {
      const { EmailSender } = await import('../../src/services/notifications/email-sender.js');
      const { NotificationService } = await import(
        '../../src/services/notifications/notification-service.js'
      );

      expect(EmailSender).toBeDefined();
      expect(NotificationService).toBeDefined();
    });

    it('should export reporting services', async () => {
      const { MetricsCalculator } = await import(
        '../../src/services/reporting/metrics-calculator.js'
      );
      const { ReportGenerator } = await import(
        '../../src/services/reporting/report-generator.js'
      );

      expect(MetricsCalculator).toBeDefined();
      expect(ReportGenerator).toBeDefined();
    });

    it('should export sync services', async () => {
      const { ContactSyncService } = await import('../../src/services/sync/contact-sync.js');
      expect(ContactSyncService).toBeDefined();
    });
  });

  describe('Jobs Layer', () => {
    it('should export job scheduler', async () => {
      const { JobScheduler } = await import('../../src/jobs/job-scheduler.js');
      expect(JobScheduler).toBeDefined();
    });

    it('should export job registry', async () => {
      const { JobRegistry } = await import('../../src/jobs/job-registry.js');
      expect(JobRegistry).toBeDefined();
    });

    it('should export job types', async () => {
      const types = await import('../../src/jobs/types.js');
      expect(types).toBeDefined();
    });
  });

  describe('API Layer', () => {
    it('should export server creation', async () => {
      const { createServer } = await import('../../src/api/server.js');
      expect(createServer).toBeDefined();
    });
  });

  describe('Utilities', () => {
    it('should export logger', async () => {
      const { logger, createLogger, createChildLogger } = await import(
        '../../src/utils/logger.js'
      );
      expect(logger).toBeDefined();
      expect(createLogger).toBeDefined();
      expect(createChildLogger).toBeDefined();
    });

    it('should export error classes', async () => {
      const {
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
      } = await import('../../src/utils/errors.js');

      expect(AppError).toBeDefined();
      expect(ValidationError).toBeDefined();
      expect(NotFoundError).toBeDefined();
      expect(DatabaseError).toBeDefined();
      expect(ScraperError).toBeDefined();
      expect(RateLimitError).toBeDefined();
      expect(ConfigurationError).toBeDefined();
      expect(AuthenticationError).toBeDefined();
      expect(AuthorizationError).toBeDefined();
      expect(isOperationalError).toBeDefined();
      expect(formatError).toBeDefined();
      expect(wrapAsync).toBeDefined();
    });

    it('should export error handler', async () => {
      const { ErrorHandler, errorHandler } = await import(
        '../../src/utils/error-handler.js'
      );
      expect(ErrorHandler).toBeDefined();
      expect(errorHandler).toBeDefined();
    });

    it('should export string utilities', async () => {
      const { capitalize, toTitleCase, truncate, normalizeWhitespace } = await import(
        '../../src/utils/strings.js'
      );
      expect(capitalize).toBeDefined();
      expect(toTitleCase).toBeDefined();
      expect(truncate).toBeDefined();
      expect(normalizeWhitespace).toBeDefined();
    });
  });

  describe('Configuration', () => {
    it('should export environment helpers', async () => {
      const { isProduction, isTest, isDevelopment, loadEnvConfig, env } = await import(
        '../../src/config/env.js'
      );
      expect(isProduction).toBeDefined();
      expect(isTest).toBeDefined();
      expect(isDevelopment).toBeDefined();
      expect(loadEnvConfig).toBeDefined();
      expect(env).toBeDefined();
    });

    it('should export email config', async () => {
      const { emailConfig } = await import('../../src/config/email.js');
      expect(emailConfig).toBeDefined();
    });
  });

  describe('Type Exports', () => {
    it('should export member types', async () => {
      // These are type-only exports, so we just verify the module loads
      const types = await import('../../src/domain/member/types.js');
      expect(types).toBeDefined();
    });

    it('should export contact types', async () => {
      const types = await import('../../src/domain/contact/types.js');
      expect(types).toBeDefined();
    });

    it('should export tracking types', async () => {
      const types = await import('../../src/domain/tracking/types.js');
      expect(types).toBeDefined();
    });

    it('should export reporting types', async () => {
      const types = await import('../../src/services/reporting/types.js');
      expect(types).toBeDefined();
    });
  });
});
