/**
 * Main application class
 * Orchestrates the referral automation system
 */

import {
  createContainer,
  destroyContainer,
  type Container,
  type ContainerOptions,
} from './container.js';
import type { DetectedTrigger } from './services/triggers/types.js';
import type { ReferralOpportunity, Alert, AlertDigest } from './services/alerts/types.js';
import type { ReferralTracking, CreateReferralInput } from './domain/tracking/types.js';
import type { Quarter, Period, GeneratedReport } from './services/reporting/types.js';

/**
 * Application status
 */
export type AppStatus = 'uninitialized' | 'running' | 'stopped';

/**
 * Main application class
 */
export class Application {
  private container: Container | null = null;
  private status: AppStatus = 'uninitialized';

  /**
   * Initialize the application
   */
  async initialize(options?: ContainerOptions): Promise<void> {
    if (this.status === 'running') {
      throw new Error('Application is already running');
    }

    this.container = createContainer(options);
    this.status = 'running';
  }

  /**
   * Shutdown the application
   */
  async shutdown(): Promise<void> {
    if (this.container) {
      await destroyContainer(this.container);
      this.container = null;
    }
    this.status = 'stopped';
  }

  /**
   * Get application status
   */
  getStatus(): AppStatus {
    return this.status;
  }

  /**
   * Get container (throws if not initialized)
   */
  getContainer(): Container {
    if (!this.container) {
      throw new Error('Application not initialized');
    }
    return this.container;
  }

  /**
   * Scan for opportunities based on contact events
   */
  async scanForOpportunities(contactId?: string): Promise<ReferralOpportunity[]> {
    const container = this.getContainer();
    const { contact: contactRepo } = container.repositories;
    const { jobChangeDetector, eventMatcher, opportunityGenerator } = container.services;

    const triggers: DetectedTrigger[] = [];

    // Get contacts to scan
    const contacts = contactId
      ? [await contactRepo.findById(contactId)].filter(Boolean)
      : await contactRepo.findAll({ limit: 100 });

    for (const contact of contacts) {
      if (!contact) continue;

      // Get recent events
      const events = await contactRepo.getEvents(contact.id);
      const recentEvents = events.filter(
        (e) => e.detectedAt > Date.now() - 30 * 24 * 60 * 60 * 1000
      );

      // Check for job changes
      for (const event of recentEvents) {
        if (event.eventType === 'job_change') {
          const jobChange = jobChangeDetector.detectChange(
            {
              jobTitle: event.rawData?.previousTitle as string | null,
              company: event.rawData?.previousCompany as string | null,
            },
            {
              jobTitle: contact.jobTitle,
              company: contact.company,
            }
          );

          if (jobChange.type !== 'none') {
            // Match against trigger definitions
            const trigger: DetectedTrigger = {
              id: `trigger-${contact.id}-${event.id}`,
              contactId: contact.id,
              contactName: contact.name,
              triggerType: 'job_change',
              description: jobChange.description ?? 'Job change detected',
              confidence: jobChange.confidence,
              metadata: {
                changeType: jobChange.type,
                previousTitle: jobChange.previousTitle,
                currentTitle: jobChange.currentTitle,
                previousCompany: jobChange.previousCompany,
                currentCompany: jobChange.currentCompany,
              },
              detectedAt: new Date(event.detectedAt),
              matchedDefinitions: [],
            };

            // Find matching member definitions
            const matches = await eventMatcher.matchTrigger(trigger);
            trigger.matchedDefinitions = matches;

            if (matches.length > 0) {
              triggers.push(trigger);
            }
          }
        }
      }
    }

    // Generate opportunities from triggers
    return opportunityGenerator.generateFromTriggers(triggers);
  }

  /**
   * Create alerts from opportunities
   */
  createAlerts(opportunities: ReferralOpportunity[]): Alert[] {
    const container = this.getContainer();
    const { alertBuilder } = container.services;

    return opportunities.map((opp) => alertBuilder.fromOpportunity(opp));
  }

  /**
   * Create a digest of alerts
   */
  createDigest(opportunities: ReferralOpportunity[], period: Period): AlertDigest {
    const container = this.getContainer();
    const { alertBuilder } = container.services;

    return alertBuilder.buildDigest(opportunities, period);
  }

  /**
   * Send alert notification
   */
  async sendAlert(alert: Alert): Promise<boolean> {
    const container = this.getContainer();
    const { notificationService } = container.services;

    return notificationService.sendAlert(alert);
  }

  /**
   * Send digest notification
   */
  async sendDigest(digest: AlertDigest): Promise<boolean> {
    const container = this.getContainer();
    const { notificationService } = container.services;

    return notificationService.sendDigest(digest);
  }

  /**
   * Record a referral
   */
  async recordReferral(
    input: CreateReferralInput,
    fromMemberId: string
  ): Promise<ReferralTracking> {
    const container = this.getContainer();
    const { tracking } = container.repositories;

    return tracking.create(input, fromMemberId);
  }

  /**
   * Generate quarterly report
   */
  async generateQuarterlyReport(quarter: Quarter): Promise<GeneratedReport> {
    const container = this.getContainer();
    const { reportGenerator } = container.services;

    return reportGenerator.generateQuarterlyReport(quarter);
  }

  /**
   * Generate member report
   */
  async generateMemberReport(memberId: string, period: Period): Promise<GeneratedReport> {
    const container = this.getContainer();
    const { reportGenerator } = container.services;

    return reportGenerator.generateMemberReport(memberId, period);
  }
}

// Export singleton instance
export const app = new Application();
