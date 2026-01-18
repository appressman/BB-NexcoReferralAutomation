import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { JobScheduler } from '../../../src/jobs/job-scheduler.js';
import { JobRegistry } from '../../../src/jobs/job-registry.js';
import type { JobResult } from '../../../src/jobs/types.js';

describe('JobScheduler', () => {
  let registry: JobRegistry;
  let scheduler: JobScheduler;

  const createMockHandler = (returnValue?: Partial<JobResult>) =>
    vi.fn(async (): Promise<JobResult> => ({
      success: true,
      message: 'Test job completed',
      duration: 100,
      ...returnValue,
    }));

  beforeEach(() => {
    registry = new JobRegistry();
    scheduler = new JobScheduler({ registry });
  });

  afterEach(() => {
    scheduler.stop();
  });

  describe('start/stop', () => {
    it('should start and stop scheduler', () => {
      registry.register({
        id: 'test-job',
        name: 'Test Job',
        schedule: '*/5 * * * *',
        handler: createMockHandler(),
      });

      scheduler.start();
      expect(scheduler.getIsRunning()).toBe(true);

      scheduler.stop();
      expect(scheduler.getIsRunning()).toBe(false);
    });

    it('should not double-start', () => {
      registry.register({
        id: 'test-job',
        name: 'Test Job',
        schedule: '*/5 * * * *',
        handler: createMockHandler(),
      });

      scheduler.start();
      scheduler.start(); // Should not throw
      expect(scheduler.getIsRunning()).toBe(true);
    });
  });

  describe('runJobNow', () => {
    it('should run job immediately', async () => {
      const handler = createMockHandler();
      registry.register({
        id: 'test-job',
        name: 'Test Job',
        schedule: '*/5 * * * *',
        handler,
      });

      const result = await scheduler.runJobNow('test-job');

      expect(result.success).toBe(true);
      expect(handler).toHaveBeenCalled();
    });

    it('should return error for non-existent job', async () => {
      const result = await scheduler.runJobNow('non-existent');

      expect(result.success).toBe(false);
      expect(result.error).toContain('not found');
    });

    it('should update last run info', async () => {
      registry.register({
        id: 'test-job',
        name: 'Test Job',
        schedule: '*/5 * * * *',
        handler: createMockHandler(),
      });

      await scheduler.runJobNow('test-job');

      const job = registry.getJob('test-job');
      expect(job?.lastRunAt).not.toBeNull();
      expect(job?.lastResult?.success).toBe(true);
    });

    it('should handle job errors', async () => {
      const handler = vi.fn(async () => {
        throw new Error('Job failed');
      });

      registry.register({
        id: 'test-job',
        name: 'Test Job',
        schedule: '*/5 * * * *',
        handler,
      });

      const result = await scheduler.runJobNow('test-job');

      expect(result.success).toBe(false);
      expect(result.error).toContain('Job failed');
    });

    it('should prevent concurrent runs of same job', async () => {
      let runCount = 0;
      const handler = vi.fn(async (): Promise<JobResult> => {
        runCount++;
        await new Promise((resolve) => setTimeout(resolve, 100));
        return { success: true, message: 'Done', duration: 100 };
      });

      registry.register({
        id: 'test-job',
        name: 'Test Job',
        schedule: '*/5 * * * *',
        handler,
      });

      // Start two runs concurrently
      const [result1, result2] = await Promise.all([
        scheduler.runJobNow('test-job'),
        scheduler.runJobNow('test-job'),
      ]);

      // One should succeed, one should fail (already running)
      const results = [result1, result2];
      const successes = results.filter((r) => r.success);
      const failures = results.filter((r) => !r.success);

      expect(successes).toHaveLength(1);
      expect(failures).toHaveLength(1);
      expect(failures[0].error).toContain('already running');
    });
  });

  describe('getStatus', () => {
    it('should return status of all jobs', () => {
      registry.register({
        id: 'job-1',
        name: 'Job 1',
        schedule: '*/5 * * * *',
        handler: createMockHandler(),
        enabled: true,
      });

      registry.register({
        id: 'job-2',
        name: 'Job 2',
        schedule: '*/10 * * * *',
        handler: createMockHandler(),
        enabled: false,
      });

      const status = scheduler.getStatus();

      expect(status).toHaveLength(2);
      expect(status.find((s) => s.id === 'job-1')?.enabled).toBe(true);
      expect(status.find((s) => s.id === 'job-2')?.enabled).toBe(false);
    });

    it('should show running status', async () => {
      const handler = vi.fn(async (): Promise<JobResult> => {
        await new Promise((resolve) => setTimeout(resolve, 50));
        return { success: true, message: 'Done', duration: 50 };
      });

      registry.register({
        id: 'test-job',
        name: 'Test Job',
        schedule: '*/5 * * * *',
        handler,
      });

      // Start job but don't await
      const runPromise = scheduler.runJobNow('test-job');

      // Small delay to let job start
      await new Promise((resolve) => setTimeout(resolve, 10));

      const status = scheduler.getStatus();
      const jobStatus = status.find((s) => s.id === 'test-job');
      expect(jobStatus?.isRunning).toBe(true);

      await runPromise;
    });
  });

  describe('refreshJob', () => {
    it('should handle enabling a job while scheduler is running', () => {
      registry.register({
        id: 'test-job',
        name: 'Test Job',
        schedule: '*/5 * * * *',
        handler: createMockHandler(),
        enabled: false,
      });

      scheduler.start();
      registry.enableJob('test-job');
      scheduler.refreshJob('test-job');

      // Should not throw, job should be scheduled now
      expect(scheduler.getIsRunning()).toBe(true);
    });

    it('should handle disabling a job while scheduler is running', () => {
      registry.register({
        id: 'test-job',
        name: 'Test Job',
        schedule: '*/5 * * * *',
        handler: createMockHandler(),
        enabled: true,
      });

      scheduler.start();
      registry.disableJob('test-job');
      scheduler.refreshJob('test-job');

      // Should not throw, job should be unscheduled now
      expect(scheduler.getIsRunning()).toBe(true);
    });
  });
});
