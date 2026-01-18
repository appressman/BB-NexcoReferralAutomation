/**
 * Integration tests for job scheduler and scheduled tasks
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { JobScheduler } from '../../src/jobs/job-scheduler.js';
import { JobRegistry } from '../../src/jobs/job-registry.js';
import { createContainer, destroyContainer, type Container } from '../../src/container.js';
import type { JobResult } from '../../src/jobs/types.js';

describe('Job Scheduler Integration', () => {
  let container: Container;
  let registry: JobRegistry;
  let scheduler: JobScheduler;

  beforeEach(async () => {
    container = createContainer({ isTest: true });
    registry = new JobRegistry();
    scheduler = new JobScheduler({ registry });
  });

  afterEach(async () => {
    scheduler.stop();
    await destroyContainer(container);
  });

  describe('Job Registration and Execution', () => {
    it('should register and execute a scan job', async () => {
      const scanResults: string[] = [];

      registry.register({
        id: 'scan-contacts',
        name: 'Scan Contacts for Opportunities',
        schedule: '0 * * * *', // Every hour
        handler: async (): Promise<JobResult> => {
          scanResults.push('scanned');
          return {
            success: true,
            message: 'Scan completed',
            duration: 100,
            metadata: { contactsScanned: 50, opportunitiesFound: 3 },
          };
        },
      });

      const result = await scheduler.runJobNow('scan-contacts');

      expect(result.success).toBe(true);
      expect(result.metadata?.opportunitiesFound).toBe(3);
      expect(scanResults).toContain('scanned');
    });

    it('should register and execute a sync job', async () => {
      let syncExecuted = false;

      registry.register({
        id: 'sync-linkedin',
        name: 'Sync LinkedIn Data',
        schedule: '0 6 * * *', // Every day at 6am
        handler: async (): Promise<JobResult> => {
          syncExecuted = true;
          return {
            success: true,
            message: 'Sync completed',
            duration: 5000,
            metadata: { profilesUpdated: 25 },
          };
        },
      });

      await scheduler.runJobNow('sync-linkedin');
      expect(syncExecuted).toBe(true);
    });

    it('should handle multiple jobs independently', async () => {
      const executionOrder: string[] = [];

      registry.register({
        id: 'job-a',
        name: 'Job A',
        schedule: '*/5 * * * *',
        handler: async (): Promise<JobResult> => {
          executionOrder.push('A');
          return { success: true, message: 'A done', duration: 10 };
        },
      });

      registry.register({
        id: 'job-b',
        name: 'Job B',
        schedule: '*/10 * * * *',
        handler: async (): Promise<JobResult> => {
          executionOrder.push('B');
          return { success: true, message: 'B done', duration: 20 };
        },
      });

      registry.register({
        id: 'job-c',
        name: 'Job C',
        schedule: '*/15 * * * *',
        handler: async (): Promise<JobResult> => {
          executionOrder.push('C');
          return { success: true, message: 'C done', duration: 30 };
        },
      });

      // Run in specific order
      await scheduler.runJobNow('job-b');
      await scheduler.runJobNow('job-a');
      await scheduler.runJobNow('job-c');

      expect(executionOrder).toEqual(['B', 'A', 'C']);
    });
  });

  describe('Job Status Management', () => {
    it('should track job status correctly', async () => {
      registry.register({
        id: 'status-job',
        name: 'Status Test Job',
        schedule: '*/5 * * * *',
        handler: async (): Promise<JobResult> => {
          return { success: true, message: 'Done', duration: 50 };
        },
        enabled: true,
      });

      // Before running
      let status = scheduler.getStatus();
      let jobStatus = status.find((s) => s.id === 'status-job');
      expect(jobStatus?.enabled).toBe(true);
      expect(jobStatus?.lastRunAt).toBeNull();

      // After running
      await scheduler.runJobNow('status-job');

      status = scheduler.getStatus();
      jobStatus = status.find((s) => s.id === 'status-job');
      expect(jobStatus?.lastRunAt).not.toBeNull();
      expect(jobStatus?.lastResult?.success).toBe(true);
    });

    it('should track failed job results', async () => {
      registry.register({
        id: 'failing-job',
        name: 'Failing Job',
        schedule: '*/5 * * * *',
        handler: async (): Promise<JobResult> => {
          throw new Error('Simulated failure');
        },
      });

      const result = await scheduler.runJobNow('failing-job');

      expect(result.success).toBe(false);
      expect(result.error).toContain('Simulated failure');

      const status = scheduler.getStatus();
      const jobStatus = status.find((s) => s.id === 'failing-job');
      expect(jobStatus?.lastResult?.success).toBe(false);
    });

    it('should enable and disable jobs dynamically', () => {
      registry.register({
        id: 'toggle-job',
        name: 'Toggle Job',
        schedule: '*/5 * * * *',
        handler: async (): Promise<JobResult> => {
          return { success: true, message: 'Done', duration: 10 };
        },
        enabled: true,
      });

      scheduler.start();

      // Disable
      registry.disableJob('toggle-job');
      scheduler.refreshJob('toggle-job');

      let status = scheduler.getStatus();
      expect(status.find((s) => s.id === 'toggle-job')?.enabled).toBe(false);

      // Re-enable
      registry.enableJob('toggle-job');
      scheduler.refreshJob('toggle-job');

      status = scheduler.getStatus();
      expect(status.find((s) => s.id === 'toggle-job')?.enabled).toBe(true);
    });
  });

  describe('Error Recovery', () => {
    it('should continue scheduler operation after job failure', async () => {
      let job1Runs = 0;
      let job2Runs = 0;

      registry.register({
        id: 'failing-job',
        name: 'Failing Job',
        schedule: '*/5 * * * *',
        handler: async (): Promise<JobResult> => {
          job1Runs++;
          throw new Error('Always fails');
        },
      });

      registry.register({
        id: 'success-job',
        name: 'Success Job',
        schedule: '*/5 * * * *',
        handler: async (): Promise<JobResult> => {
          job2Runs++;
          return { success: true, message: 'Success', duration: 10 };
        },
      });

      // Run failing job first
      await scheduler.runJobNow('failing-job');

      // Success job should still work
      const result = await scheduler.runJobNow('success-job');

      expect(result.success).toBe(true);
      expect(job1Runs).toBe(1);
      expect(job2Runs).toBe(1);
    });

    it('should capture error details in job result', async () => {
      registry.register({
        id: 'error-detail-job',
        name: 'Error Detail Job',
        schedule: '*/5 * * * *',
        handler: async (): Promise<JobResult> => {
          const error = new Error('Detailed error message');
          error.name = 'CustomError';
          throw error;
        },
      });

      const result = await scheduler.runJobNow('error-detail-job');

      expect(result.success).toBe(false);
      expect(result.error).toContain('Detailed error message');
    });
  });

  describe('Job with Repository Access', () => {
    it('should execute job that queries database', async () => {
      const { member: memberRepo } = container.repositories;

      // Setup some test data
      await memberRepo.create({
        name: 'Test Member 1',
        businessName: 'Test Co',
        profession: 'Consultant',
        email: 'test1@example.com',
      });

      await memberRepo.create({
        name: 'Test Member 2',
        businessName: 'Test Co 2',
        profession: 'Advisor',
        email: 'test2@example.com',
      });

      let memberCount = 0;

      registry.register({
        id: 'db-query-job',
        name: 'Database Query Job',
        schedule: '0 * * * *',
        handler: async (): Promise<JobResult> => {
          const allMembers = await memberRepo.findAll();
          memberCount = allMembers.length;
          return {
            success: true,
            message: `Found ${memberCount} active members`,
            duration: 50,
            metadata: { memberCount },
          };
        },
      });

      const result = await scheduler.runJobNow('db-query-job');

      expect(result.success).toBe(true);
      expect(memberCount).toBe(2);
      expect(result.metadata?.memberCount).toBe(2);
    });

    it('should execute job that creates referral tracking', async () => {
      const { member: memberRepo, contact: contactRepo, tracking: trackingRepo } = container.repositories;

      const member = await memberRepo.create({
        name: 'Tracker',
        businessName: 'Track Co',
        profession: 'Business Coach',
        email: 'tracker@example.com',
      });

      const contact = await contactRepo.create({
        name: 'Tracked Contact',
        source: 'manual',
      });

      let createdReferralId: string | null = null;

      registry.register({
        id: 'create-referral-job',
        name: 'Create Referral Job',
        schedule: '0 * * * *',
        handler: async (): Promise<JobResult> => {
          const referral = await trackingRepo.create({
            contactId: contact.id,
            toMemberId: member.id,
          }, member.id);
          createdReferralId = referral.id;
          return {
            success: true,
            message: 'Referral created',
            duration: 30,
            metadata: { referralId: referral.id },
          };
        },
      });

      const result = await scheduler.runJobNow('create-referral-job');

      expect(result.success).toBe(true);
      expect(createdReferralId).not.toBeNull();

      // Verify in database
      const saved = await trackingRepo.findById(createdReferralId!);
      expect(saved).toBeDefined();
      expect(saved?.outcome).toBe('pending');
    });
  });

  describe('Concurrent Job Execution', () => {
    it('should prevent same job from running concurrently', async () => {
      let concurrentRuns = 0;
      let maxConcurrent = 0;

      registry.register({
        id: 'slow-job',
        name: 'Slow Job',
        schedule: '*/5 * * * *',
        handler: async (): Promise<JobResult> => {
          concurrentRuns++;
          maxConcurrent = Math.max(maxConcurrent, concurrentRuns);
          await new Promise((resolve) => setTimeout(resolve, 100));
          concurrentRuns--;
          return { success: true, message: 'Done', duration: 100 };
        },
      });

      // Try to run same job concurrently
      const results = await Promise.all([
        scheduler.runJobNow('slow-job'),
        scheduler.runJobNow('slow-job'),
      ]);

      // One should succeed, one should fail
      const successes = results.filter((r) => r.success);
      const failures = results.filter((r) => !r.success);

      expect(successes).toHaveLength(1);
      expect(failures).toHaveLength(1);
      expect(maxConcurrent).toBe(1);
    });

    it('should allow different jobs to run concurrently', async () => {
      let job1Running = false;
      let job2Running = false;
      let bothRunning = false;

      registry.register({
        id: 'concurrent-1',
        name: 'Concurrent 1',
        schedule: '*/5 * * * *',
        handler: async (): Promise<JobResult> => {
          job1Running = true;
          if (job2Running) bothRunning = true;
          await new Promise((resolve) => setTimeout(resolve, 50));
          job1Running = false;
          return { success: true, message: 'Done 1', duration: 50 };
        },
      });

      registry.register({
        id: 'concurrent-2',
        name: 'Concurrent 2',
        schedule: '*/5 * * * *',
        handler: async (): Promise<JobResult> => {
          job2Running = true;
          if (job1Running) bothRunning = true;
          await new Promise((resolve) => setTimeout(resolve, 50));
          job2Running = false;
          return { success: true, message: 'Done 2', duration: 50 };
        },
      });

      // Run different jobs concurrently
      const results = await Promise.all([
        scheduler.runJobNow('concurrent-1'),
        scheduler.runJobNow('concurrent-2'),
      ]);

      expect(results[0].success).toBe(true);
      expect(results[1].success).toBe(true);
      expect(bothRunning).toBe(true);
    });
  });

  describe('Job Metadata', () => {
    it('should capture comprehensive job metadata', async () => {
      registry.register({
        id: 'metadata-job',
        name: 'Metadata Job',
        schedule: '0 * * * *',
        handler: async (): Promise<JobResult> => {
          return {
            success: true,
            message: 'Completed with metadata',
            duration: 150,
            metadata: {
              recordsProcessed: 100,
              recordsCreated: 5,
              recordsUpdated: 20,
              recordsSkipped: 75,
              warnings: ['Low confidence match found'],
            },
          };
        },
      });

      const result = await scheduler.runJobNow('metadata-job');

      expect(result.metadata?.recordsProcessed).toBe(100);
      expect(result.metadata?.recordsCreated).toBe(5);
      expect(result.metadata?.warnings).toContain('Low confidence match found');
    });
  });
});
