/**
 * Job scheduler types
 */

/**
 * Result of a job execution
 */
export interface JobResult {
  success: boolean;
  message: string;
  data?: unknown;
  duration: number;
  error?: string;
}

/**
 * Job handler function
 */
export type JobHandler = () => Promise<JobResult>;

/**
 * Job definition
 */
export interface Job {
  id: string;
  name: string;
  schedule: string; // cron expression
  handler: JobHandler;
  enabled: boolean;
  lastRunAt: number | null;
  lastResult: JobResult | null;
}

/**
 * Input for creating a job
 */
export interface CreateJobInput {
  id: string;
  name: string;
  schedule: string;
  handler: JobHandler;
  enabled?: boolean;
}

/**
 * Job execution status
 */
export interface JobStatus {
  id: string;
  name: string;
  enabled: boolean;
  isRunning: boolean;
  lastRunAt: number | null;
  nextRunAt: number | null;
  lastResult: JobResult | null;
}
