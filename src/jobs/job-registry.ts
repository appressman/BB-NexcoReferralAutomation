/**
 * Job registry
 * Manages registered jobs
 */

import type { Job, CreateJobInput } from './types.js';

/**
 * Registry for managing jobs
 */
export class JobRegistry {
  private jobs: Map<string, Job> = new Map();

  /**
   * Register a new job
   */
  register(input: CreateJobInput): void {
    if (this.jobs.has(input.id)) {
      throw new Error(`Job with id '${input.id}' already exists`);
    }

    const job: Job = {
      id: input.id,
      name: input.name,
      schedule: input.schedule,
      handler: input.handler,
      enabled: input.enabled ?? true,
      lastRunAt: null,
      lastResult: null,
    };

    this.jobs.set(input.id, job);
  }

  /**
   * Unregister a job
   */
  unregister(jobId: string): boolean {
    return this.jobs.delete(jobId);
  }

  /**
   * Get a job by ID
   */
  getJob(jobId: string): Job | undefined {
    return this.jobs.get(jobId);
  }

  /**
   * Get all registered jobs
   */
  getAllJobs(): Job[] {
    return Array.from(this.jobs.values());
  }

  /**
   * Get enabled jobs only
   */
  getEnabledJobs(): Job[] {
    return this.getAllJobs().filter((job) => job.enabled);
  }

  /**
   * Enable a job
   */
  enableJob(jobId: string): boolean {
    const job = this.jobs.get(jobId);
    if (!job) return false;

    job.enabled = true;
    return true;
  }

  /**
   * Disable a job
   */
  disableJob(jobId: string): boolean {
    const job = this.jobs.get(jobId);
    if (!job) return false;

    job.enabled = false;
    return true;
  }

  /**
   * Update job's last run info
   */
  updateLastRun(jobId: string, result: Job['lastResult']): void {
    const job = this.jobs.get(jobId);
    if (job) {
      job.lastRunAt = Date.now();
      job.lastResult = result;
    }
  }

  /**
   * Clear all jobs
   */
  clear(): void {
    this.jobs.clear();
  }
}
