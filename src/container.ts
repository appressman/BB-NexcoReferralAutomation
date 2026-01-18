/**
 * Dependency injection container
 * Wires all application components together
 */

import { createDatabase, createTestDatabase, type DrizzleDB } from './db/connection.js';
import { runMigrations } from './db/migrate.js';
import { MemberRepository } from './domain/member/repository.js';
import { ContactRepository } from './domain/contact/repository.js';
import { TrackingRepository } from './domain/tracking/repository.js';
import { JobChangeDetector } from './services/triggers/job-change-detector.js';
import { EventMatcher } from './services/triggers/event-matcher.js';
import { SourceCorrelator } from './services/triggers/source-correlator.js';
import { OpportunityGenerator } from './services/alerts/opportunity-generator.js';
import { AlertBuilder } from './services/alerts/alert-builder.js';
import { AlertFormatter } from './services/alerts/alert-formatter.js';
import { EmailSender, MockEmailSender } from './services/notifications/email-sender.js';
import { NotificationService } from './services/notifications/notification-service.js';
import { MetricsCalculator } from './services/reporting/metrics-calculator.js';
import { ReportGenerator } from './services/reporting/report-generator.js';
import { ContactSyncService } from './services/sync/contact-sync.js';
import { emailConfig } from './config/email.js';

/**
 * Repository instances
 */
export interface Repositories {
  member: MemberRepository;
  contact: ContactRepository;
  tracking: TrackingRepository;
}

/**
 * Service instances
 */
export interface Services {
  jobChangeDetector: JobChangeDetector;
  eventMatcher: EventMatcher;
  sourceCorrelator: SourceCorrelator;
  opportunityGenerator: OpportunityGenerator;
  alertBuilder: AlertBuilder;
  alertFormatter: AlertFormatter;
  emailSender: EmailSender;
  notificationService: NotificationService;
  metricsCalculator: MetricsCalculator;
  reportGenerator: ReportGenerator;
  contactSync: ContactSyncService;
}

/**
 * Application container
 */
export interface Container {
  db: DrizzleDB;
  repositories: Repositories;
  services: Services;
}

/**
 * Container creation options
 */
export interface ContainerOptions {
  databaseUrl?: string;
  isTest?: boolean;
  recipientEmail?: string;
}

/**
 * Create and initialize the application container
 */
export function createContainer(options?: ContainerOptions): Container {
  // Initialize database
  const db = options?.isTest ? createTestDatabase() : createDatabase(options?.databaseUrl);

  // Run migrations
  runMigrations(db);

  // Create repositories
  const repositories: Repositories = {
    member: new MemberRepository(db),
    contact: new ContactRepository(db),
    tracking: new TrackingRepository(db),
  };

  // Create email sender
  const emailSender = options?.isTest
    ? new MockEmailSender()
    : new EmailSender();

  // Determine recipient email
  const recipientEmail = options?.recipientEmail ?? emailConfig.EMAIL_TO ?? 'noreply@example.com';

  // Create services
  const alertFormatter = new AlertFormatter();
  const metricsCalculator = new MetricsCalculator({ db });

  const services: Services = {
    jobChangeDetector: new JobChangeDetector(),
    eventMatcher: new EventMatcher(db),
    sourceCorrelator: new SourceCorrelator(db),
    opportunityGenerator: new OpportunityGenerator(db),
    alertBuilder: new AlertBuilder(),
    alertFormatter,
    emailSender,
    notificationService: new NotificationService({
      emailSender,
      recipientEmail,
      formatter: alertFormatter,
    }),
    metricsCalculator,
    reportGenerator: new ReportGenerator(metricsCalculator),
    contactSync: new ContactSyncService(db),
  };

  return {
    db,
    repositories,
    services,
  };
}

/**
 * Destroy container and clean up resources
 */
export async function destroyContainer(container: Container): Promise<void> {
  // Close database connection
  const sqliteDb = (container.db as unknown as { $client: { close: () => void } }).$client;
  if (sqliteDb && typeof sqliteDb.close === 'function') {
    sqliteDb.close();
  }
}
