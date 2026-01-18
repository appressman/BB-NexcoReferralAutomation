/**
 * Job scheduler
 * Executes jobs on schedule using cron
 */

import cron, { type ScheduledTask } from 'node-cron';
import type { JobRegistry } from './job-registry.js';
import type { JobResult, JobStatus } from './types.js';

/**
 * Scheduler options
 */
export interface SchedulerOptions {
  registry: JobRegistry;
}

/**
 * Schedules and executes jobs
 */
export class JobScheduler {
  private registry: JobRegistry;
  private tasks: Map<string, ScheduledTask> = new Map();
  private runningJobs: Set<string> = new Set();
  private isRunning: boolean = false;

  constructor(options: SchedulerOptions) {
    this.registry = options.registry;
  }

  /**
   * Start the scheduler
   */
  start(): void {
    if (this.isRunning) {
      return;
    }

    const jobs = this.registry.getEnabledJobs();

    for (const job of jobs) {
      this.scheduleJob(job.id);
    }

    this.isRunning = true;
  }

  /**
   * Stop the scheduler
   */
  stop(): void {
    for (const task of this.tasks.values()) {
      task.stop();
    }

    this.tasks.clear();
    this.isRunning = false;
  }

  /**
   * Schedule a specific job
   */
  private scheduleJob(jobId: string): void {
    const job = this.registry.getJob(jobId);
    if (!job || !job.enabled) {
      return;
    }

    // Stop existing task if any
    const existingTask = this.tasks.get(jobId);
    if (existingTask) {
      existingTask.stop();
    }

    // Validate cron expression
    if (!cron.validate(job.schedule)) {
      console.error(`Invalid cron expression for job ${jobId}: ${job.schedule}`);
      return;
    }

    // Create new scheduled task
    const task = cron.schedule(job.schedule, async () => {
      await this.executeJob(jobId);
    });

    this.tasks.set(jobId, task);
  }

  /**
   * Run a job immediately
   */
  async runJobNow(jobId: string): Promise<JobResult> {
    return this.executeJob(jobId);
  }

  /**
   * Execute a job
   */
  private async executeJob(jobId: string): Promise<JobResult> {
    const job = this.registry.getJob(jobId);

    if (!job) {
      return {
        success: false,
        message: `Job not found: ${jobId}`,
        duration: 0,
        error: 'Job not found',
      };
    }

    if (this.runningJobs.has(jobId)) {
      return {
        success: false,
        message: `Job ${jobId} is already running`,
        duration: 0,
        error: 'Job already running',
      };
    }

    this.runningJobs.add(jobId);
    const startTime = Date.now();

    try {
      const result = await job.handler();
      const duration = Date.now() - startTime;

      const finalResult: JobResult = {
        ...result,
        duration,
      };

      this.registry.updateLastRun(jobId, finalResult);
      return finalResult;
    } catch (error) {
      const duration = Date.now() - startTime;
      const result: JobResult = {
        success: false,
        message: `Job ${jobId} failed`,
        duration,
        error: error instanceof Error ? error.message : 'Unknown error',
      };

      this.registry.updateLastRun(jobId, result);
      return result;
    } finally {
      this.runningJobs.delete(jobId);
    }
  }

  /**
   * Get status of all jobs
   */
  getStatus(): JobStatus[] {
    const jobs = this.registry.getAllJobs();

    return jobs.map((job) => ({
      id: job.id,
      name: job.name,
      enabled: job.enabled,
      isRunning: this.runningJobs.has(job.id),
      lastRunAt: job.lastRunAt,
      nextRunAt: null, // Would need complex cron parsing
      lastResult: job.lastResult,
    }));
  }

  /**
   * Check if scheduler is running
   */
  getIsRunning(): boolean {
    return this.isRunning;
  }

  /**
   * Refresh a job's schedule (after enable/disable)
   */
  refreshJob(jobId: string): void {
    const job = this.registry.getJob(jobId);
    const existingTask = this.tasks.get(jobId);

    if (existingTask) {
      existingTask.stop();
      this.tasks.delete(jobId);
    }

    if (job?.enabled && this.isRunning) {
      this.scheduleJob(jobId);
    }
  }
}
