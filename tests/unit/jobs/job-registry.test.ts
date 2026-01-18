import { describe, it, expect, beforeEach } from 'vitest';
import { JobRegistry } from '../../../src/jobs/job-registry.js';
import type { JobResult } from '../../../src/jobs/types.js';

describe('JobRegistry', () => {
  let registry: JobRegistry;

  const createMockHandler = () => async (): Promise<JobResult> => ({
    success: true,
    message: 'Test job completed',
    duration: 100,
  });

  beforeEach(() => {
    registry = new JobRegistry();
  });

  describe('register', () => {
    it('should register a new job', () => {
      registry.register({
        id: 'test-job',
        name: 'Test Job',
        schedule: '*/5 * * * *',
        handler: createMockHandler(),
      });

      const job = registry.getJob('test-job');
      expect(job).toBeDefined();
      expect(job?.name).toBe('Test Job');
    });

    it('should throw if job already exists', () => {
      registry.register({
        id: 'test-job',
        name: 'Test Job',
        schedule: '*/5 * * * *',
        handler: createMockHandler(),
      });

      expect(() =>
        registry.register({
          id: 'test-job',
          name: 'Duplicate Job',
          schedule: '*/5 * * * *',
          handler: createMockHandler(),
        })
      ).toThrow('already exists');
    });

    it('should default to enabled', () => {
      registry.register({
        id: 'test-job',
        name: 'Test Job',
        schedule: '*/5 * * * *',
        handler: createMockHandler(),
      });

      const job = registry.getJob('test-job');
      expect(job?.enabled).toBe(true);
    });

    it('should respect enabled option', () => {
      registry.register({
        id: 'test-job',
        name: 'Test Job',
        schedule: '*/5 * * * *',
        handler: createMockHandler(),
        enabled: false,
      });

      const job = registry.getJob('test-job');
      expect(job?.enabled).toBe(false);
    });
  });

  describe('unregister', () => {
    it('should unregister existing job', () => {
      registry.register({
        id: 'test-job',
        name: 'Test Job',
        schedule: '*/5 * * * *',
        handler: createMockHandler(),
      });

      const result = registry.unregister('test-job');
      expect(result).toBe(true);
      expect(registry.getJob('test-job')).toBeUndefined();
    });

    it('should return false for non-existent job', () => {
      const result = registry.unregister('non-existent');
      expect(result).toBe(false);
    });
  });

  describe('getJob', () => {
    it('should return job by ID', () => {
      registry.register({
        id: 'test-job',
        name: 'Test Job',
        schedule: '*/5 * * * *',
        handler: createMockHandler(),
      });

      const job = registry.getJob('test-job');
      expect(job?.id).toBe('test-job');
    });

    it('should return undefined for non-existent job', () => {
      const job = registry.getJob('non-existent');
      expect(job).toBeUndefined();
    });
  });

  describe('getAllJobs', () => {
    it('should return all jobs', () => {
      registry.register({
        id: 'job-1',
        name: 'Job 1',
        schedule: '*/5 * * * *',
        handler: createMockHandler(),
      });

      registry.register({
        id: 'job-2',
        name: 'Job 2',
        schedule: '*/10 * * * *',
        handler: createMockHandler(),
      });

      const jobs = registry.getAllJobs();
      expect(jobs).toHaveLength(2);
    });
  });

  describe('getEnabledJobs', () => {
    it('should return only enabled jobs', () => {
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

      const jobs = registry.getEnabledJobs();
      expect(jobs).toHaveLength(1);
      expect(jobs[0].id).toBe('job-1');
    });
  });

  describe('enableJob', () => {
    it('should enable a disabled job', () => {
      registry.register({
        id: 'test-job',
        name: 'Test Job',
        schedule: '*/5 * * * *',
        handler: createMockHandler(),
        enabled: false,
      });

      const result = registry.enableJob('test-job');
      expect(result).toBe(true);
      expect(registry.getJob('test-job')?.enabled).toBe(true);
    });

    it('should return false for non-existent job', () => {
      const result = registry.enableJob('non-existent');
      expect(result).toBe(false);
    });
  });

  describe('disableJob', () => {
    it('should disable an enabled job', () => {
      registry.register({
        id: 'test-job',
        name: 'Test Job',
        schedule: '*/5 * * * *',
        handler: createMockHandler(),
        enabled: true,
      });

      const result = registry.disableJob('test-job');
      expect(result).toBe(true);
      expect(registry.getJob('test-job')?.enabled).toBe(false);
    });
  });

  describe('updateLastRun', () => {
    it('should update last run info', () => {
      registry.register({
        id: 'test-job',
        name: 'Test Job',
        schedule: '*/5 * * * *',
        handler: createMockHandler(),
      });

      const result: JobResult = {
        success: true,
        message: 'Completed',
        duration: 100,
      };

      registry.updateLastRun('test-job', result);

      const job = registry.getJob('test-job');
      expect(job?.lastRunAt).not.toBeNull();
      expect(job?.lastResult).toEqual(result);
    });
  });

  describe('clear', () => {
    it('should remove all jobs', () => {
      registry.register({
        id: 'job-1',
        name: 'Job 1',
        schedule: '*/5 * * * *',
        handler: createMockHandler(),
      });

      registry.register({
        id: 'job-2',
        name: 'Job 2',
        schedule: '*/10 * * * *',
        handler: createMockHandler(),
      });

      registry.clear();
      expect(registry.getAllJobs()).toHaveLength(0);
    });
  });
});
