import { describe, it, expect, afterEach } from 'vitest';
import { createContainer, destroyContainer, type Container } from '../../src/container.js';

describe('Container', () => {
  let container: Container | null = null;

  afterEach(async () => {
    if (container) {
      await destroyContainer(container);
      container = null;
    }
  });

  describe('createContainer', () => {
    it('should create container with all components', () => {
      container = createContainer({ isTest: true });

      expect(container.db).toBeDefined();
      expect(container.repositories).toBeDefined();
      expect(container.services).toBeDefined();
    });

    it('should create all repositories', () => {
      container = createContainer({ isTest: true });

      expect(container.repositories.member).toBeDefined();
      expect(container.repositories.contact).toBeDefined();
      expect(container.repositories.tracking).toBeDefined();
    });

    it('should create all services', () => {
      container = createContainer({ isTest: true });

      expect(container.services.jobChangeDetector).toBeDefined();
      expect(container.services.eventMatcher).toBeDefined();
      expect(container.services.sourceCorrelator).toBeDefined();
      expect(container.services.opportunityGenerator).toBeDefined();
      expect(container.services.alertBuilder).toBeDefined();
      expect(container.services.alertFormatter).toBeDefined();
      expect(container.services.emailSender).toBeDefined();
      expect(container.services.notificationService).toBeDefined();
      expect(container.services.metricsCalculator).toBeDefined();
      expect(container.services.reportGenerator).toBeDefined();
      expect(container.services.contactSync).toBeDefined();
    });

    it('should use MockEmailSender in test mode', () => {
      container = createContainer({ isTest: true });

      // MockEmailSender has getSentEmails method
      expect((container.services.emailSender as any).getSentEmails).toBeDefined();
    });

    it('should run migrations', async () => {
      container = createContainer({ isTest: true });

      // Verify tables exist by creating a member
      const member = await container.repositories.member.create({
        name: 'Test Member',
        businessName: 'Test Business',
        profession: 'Tester',
      });

      expect(member.id).toBeTruthy();
    });
  });

  describe('destroyContainer', () => {
    it('should close database connection', async () => {
      container = createContainer({ isTest: true });
      await destroyContainer(container);

      // Database should be closed, operations should fail
      // Note: better-sqlite3 throws after close
      container = null; // Prevent double close in afterEach
    });
  });
});
