# NOVA Core Referral Automation - Implementation Checklist

Use this checklist to track implementation progress. Check off items as they are completed.

---

## Phase 1: Foundation

### 1.1 Initialize TypeScript Project
- [ ] Create package.json with ESM configuration
- [ ] Install TypeScript and dev dependencies
- [ ] Configure tsconfig.json
- [ ] Create folder structure (src/, tests/, scripts/)
- [ ] Create minimal src/index.ts
- [ ] Verify build passes
- [ ] Verify initial test passes

### 1.2 Configure Vitest and ESLint
- [ ] Create vitest.config.ts
- [ ] Create tests/setup.ts with helpers
- [ ] Create eslint.config.js (flat config)
- [ ] Create .prettierrc
- [ ] Create .prettierignore and .eslintignore
- [ ] Create src/utils/strings.ts with capitalize()
- [ ] Create tests/unit/utils/strings.test.ts
- [ ] Verify lint passes
- [ ] Verify tests pass

### 1.3 Database Setup with Drizzle ORM
- [ ] Install drizzle-orm and better-sqlite3
- [ ] Create src/config/env.ts
- [ ] Create src/db/connection.ts
- [ ] Create drizzle.config.ts
- [ ] Create src/db/schema/index.ts
- [ ] Create src/db/index.ts
- [ ] Add db:generate, db:migrate scripts
- [ ] Create .env.example
- [ ] Update .gitignore
- [ ] Create tests/unit/db/connection.test.ts
- [ ] Verify database can be created

### 1.4 Member Schema and Types
- [ ] Create src/db/schema/members.ts (members table)
- [ ] Create referral_criteria table schema
- [ ] Create trigger_definitions table schema
- [ ] Create src/domain/member/types.ts
- [ ] Create src/domain/member/validation.ts
- [ ] Update src/db/schema/index.ts
- [ ] Create tests/unit/domain/member/validation.test.ts
- [ ] Run migration to create tables
- [ ] Verify tables created correctly

### 1.5 Member Repository
- [ ] Create src/domain/member/repository.ts
- [ ] Implement create() method
- [ ] Implement findById() method
- [ ] Implement findByName() method
- [ ] Implement findAll() method
- [ ] Implement update() method
- [ ] Implement delete() method
- [ ] Implement setReferralCriteria() method
- [ ] Implement getReferralCriteria() method
- [ ] Implement addTriggerDefinition() method
- [ ] Implement getTriggerDefinitions() method
- [ ] Implement deleteTriggerDefinition() method
- [ ] Create src/utils/uuid.ts
- [ ] Create src/utils/timestamp.ts
- [ ] Create tests/unit/domain/member/repository.test.ts
- [ ] Create src/domain/member/index.ts
- [ ] Verify all repository tests pass

### 1.6 Contact Schema and Types
- [ ] Create src/db/schema/contacts.ts (contacts table)
- [ ] Create contact_events table schema
- [ ] Create indexes
- [ ] Create src/domain/contact/types.ts
- [ ] Create src/domain/contact/validation.ts
- [ ] Update src/db/schema/index.ts
- [ ] Create tests/unit/domain/contact/validation.test.ts
- [ ] Verify validation tests pass

### 1.7 Contact Repository
- [ ] Create src/domain/contact/repository.ts
- [ ] Implement create() method
- [ ] Implement findById() method
- [ ] Implement findByLinkedInId() method
- [ ] Implement findByEmail() method
- [ ] Implement findByName() method
- [ ] Implement search() method
- [ ] Implement findAll() method
- [ ] Implement update() method
- [ ] Implement delete() method
- [ ] Implement findDuplicates() method
- [ ] Implement upsertByLinkedIn() method
- [ ] Implement addEvent() method
- [ ] Implement getEvents() method
- [ ] Implement getRecentEvents() method
- [ ] Create src/domain/contact/deduplication.ts
- [ ] Implement normalizeContactName()
- [ ] Implement calculateNameSimilarity()
- [ ] Implement isDuplicateCandidate()
- [ ] Create tests/unit/domain/contact/repository.test.ts
- [ ] Create tests/unit/domain/contact/deduplication.test.ts
- [ ] Create src/domain/contact/index.ts
- [ ] Verify all tests pass

### 1.8 Seed NOVA Core Member Data
- [ ] Create src/db/seeds/nova-core-members.ts
- [ ] Add all 15 NOVA Core members
- [ ] Create src/db/seeds/nova-core-criteria.ts
- [ ] Add referral criteria for each member
- [ ] Create src/db/seeds/nova-core-triggers.ts
- [ ] Add trigger definitions for each member
- [ ] Create scripts/seed.ts
- [ ] Add npm script "db:seed"
- [ ] Create tests/integration/seed.test.ts
- [ ] Verify seed populates all data correctly

---

## Phase 2: Data Ingestion

### 2.1 Puppeteer Setup and Browser Management
- [ ] Install puppeteer
- [ ] Create src/services/scraper/browser.ts
- [ ] Implement BrowserManager class
- [ ] Implement launch() method
- [ ] Implement getPage() method
- [ ] Implement close() method
- [ ] Create src/services/scraper/rate-limiter.ts
- [ ] Implement RateLimiter class
- [ ] Implement waitForSlot() method
- [ ] Implement throttle() method
- [ ] Create src/services/scraper/utils.ts
- [ ] Implement helper functions
- [ ] Create tests/unit/services/scraper/rate-limiter.test.ts
- [ ] Create tests/unit/services/scraper/browser.test.ts
- [ ] Create src/services/scraper/index.ts
- [ ] Verify all tests pass

### 2.2 LinkedIn Login Prompt Handler
- [ ] Create src/services/scraper/linkedin/auth-wall.ts
- [ ] Implement LinkedInAuthWallHandler class
- [ ] Implement detectAuthWall() method
- [ ] Implement dismissAuthWall() method
- [ ] Implement waitForContentLoad() method
- [ ] Create src/services/scraper/linkedin/selectors.ts
- [ ] Define auth wall selectors
- [ ] Define profile selectors
- [ ] Create tests/unit/services/scraper/linkedin/auth-wall.test.ts
- [ ] Verify tests pass

### 2.3 LinkedIn Profile Scraper
- [ ] Create src/services/scraper/linkedin/profile-scraper.ts
- [ ] Implement LinkedInProfileScraper class
- [ ] Implement scrapeProfile() method
- [ ] Implement scrapeProfiles() method
- [ ] Implement extractBasicInfo() method
- [ ] Implement extractExperience() method
- [ ] Implement extractEducation() method
- [ ] Implement extractSkills() method
- [ ] Create src/services/scraper/linkedin/data-mapper.ts
- [ ] Implement mapLinkedInToContact()
- [ ] Create src/services/scraper/linkedin/index.ts
- [ ] Create tests/unit/services/scraper/linkedin/profile-scraper.test.ts
- [ ] Create tests/integration/services/scraper/linkedin/profile-scraper.test.ts
- [ ] Verify all tests pass

### 2.4 neXco Profile Scraper
- [ ] Create src/services/scraper/nexco/selectors.ts
- [ ] Create src/services/scraper/nexco/chapter-scraper.ts
- [ ] Implement NexcoChapterScraper class
- [ ] Implement scrapeChapterList() method
- [ ] Implement scrapeProfile() method
- [ ] Implement scrapeChapterFull() method
- [ ] Create src/services/scraper/nexco/sync-service.ts
- [ ] Implement NexcoSyncService class
- [ ] Implement syncChapter() method
- [ ] Implement syncMember() method
- [ ] Create src/services/scraper/nexco/index.ts
- [ ] Create tests/unit/services/scraper/nexco/chapter-scraper.test.ts
- [ ] Create tests/integration/services/scraper/nexco/sync-service.test.ts
- [ ] Verify all tests pass

### 2.5 CSV Contact Import
- [ ] Install csv-parse
- [ ] Create src/services/import/csv-parser.ts
- [ ] Implement CsvParser class
- [ ] Implement parse() method
- [ ] Implement parseString() method
- [ ] Create src/services/import/field-mapper.ts
- [ ] Implement FieldMapper class
- [ ] Implement mapRow() method
- [ ] Implement createMappingFromHeaders()
- [ ] Create src/services/import/contact-importer.ts
- [ ] Implement ContactImporter class
- [ ] Implement importFromCsv() method
- [ ] Implement importContacts() method
- [ ] Create scripts/import-contacts.ts
- [ ] Add npm script "import:contacts"
- [ ] Create tests/unit/services/import/csv-parser.test.ts
- [ ] Create tests/unit/services/import/field-mapper.test.ts
- [ ] Create tests/unit/services/import/contact-importer.test.ts
- [ ] Create src/services/import/index.ts
- [ ] Verify all tests pass

---

## Phase 3: Trigger Detection

### 3.1 Text Processing Utilities
- [ ] Create src/services/matching/text-processor.ts
- [ ] Implement TextProcessor class
- [ ] Implement tokenize() method
- [ ] Implement normalize() method
- [ ] Implement extractKeyPhrases() method
- [ ] Implement stemWord() method
- [ ] Define STOP_WORDS constant
- [ ] Create src/services/matching/keyword-matcher.ts
- [ ] Implement KeywordMatcher class
- [ ] Implement match() method
- [ ] Implement matchAny() method
- [ ] Implement matchAll() method
- [ ] Implement countMatches() method
- [ ] Implement calculateRelevance() method
- [ ] Create src/services/matching/similarity.ts
- [ ] Implement levenshteinDistance()
- [ ] Implement jaccardSimilarity()
- [ ] Implement cosineSimilarity()
- [ ] Implement fuzzyMatch()
- [ ] Create tests/unit/services/matching/text-processor.test.ts
- [ ] Create tests/unit/services/matching/keyword-matcher.test.ts
- [ ] Create tests/unit/services/matching/similarity.test.ts
- [ ] Create src/services/matching/index.ts
- [ ] Verify all tests pass

### 3.2 Event Detection Service
- [ ] Create src/services/detection/event-detector.ts
- [ ] Implement EventDetector class
- [ ] Implement detectJobChange() method
- [ ] Implement detectMilestone() method
- [ ] Implement detectLifeEvent() method
- [ ] Implement detectKeywordTrigger() method
- [ ] Implement detectAllEvents() method
- [ ] Create src/services/detection/event-processor.ts
- [ ] Implement EventProcessor class
- [ ] Implement processContactUpdate() method
- [ ] Implement processNewContact() method
- [ ] Implement scanContactsForEvents() method
- [ ] Create tests/unit/services/detection/event-detector.test.ts
- [ ] Create tests/unit/services/detection/event-processor.test.ts
- [ ] Create src/services/detection/index.ts
- [ ] Verify all tests pass

### 3.3 Trigger Rules Engine
- [ ] Create src/services/rules/rule-types.ts
- [ ] Define TriggerRule interface
- [ ] Define RuleCondition interface
- [ ] Define ConditionOperator type
- [ ] Create src/services/rules/condition-evaluator.ts
- [ ] Implement ConditionEvaluator class
- [ ] Implement evaluate() method
- [ ] Implement evaluateAll() method
- [ ] Implement operator evaluation methods
- [ ] Create src/services/rules/rule-engine.ts
- [ ] Implement RuleEngine class
- [ ] Implement loadRulesForMember() method
- [ ] Implement loadAllRules() method
- [ ] Implement evaluateContactAgainstRule() method
- [ ] Implement evaluateContactAgainstMember() method
- [ ] Implement findMatchingMembers() method
- [ ] Create src/services/rules/rule-builder.ts
- [ ] Implement RuleBuilder helper class
- [ ] Create tests/unit/services/rules/condition-evaluator.test.ts
- [ ] Create tests/unit/services/rules/rule-engine.test.ts
- [ ] Create src/services/rules/index.ts
- [ ] Verify all tests pass

---

## Phase 4: Alerts & Output

### 4.1 Referral Opportunity Model
- [ ] Create src/db/schema/opportunities.ts
- [ ] Define referral_opportunities table
- [ ] Create indexes
- [ ] Create src/domain/opportunity/types.ts
- [ ] Define OpportunityStatus type
- [ ] Define ReferralOpportunity interface
- [ ] Define OpportunityContext interface
- [ ] Define CreateOpportunityInput interface
- [ ] Create src/domain/opportunity/repository.ts
- [ ] Implement OpportunityRepository class
- [ ] Implement create() method
- [ ] Implement findById() method
- [ ] Implement findByContactAndMember() method
- [ ] Implement findByStatus() method
- [ ] Implement findRecent() method
- [ ] Implement updateStatus() method
- [ ] Implement markReviewed() method
- [ ] Implement markReferred() method
- [ ] Implement dismiss() method
- [ ] Implement getStats() method
- [ ] Update src/db/schema/index.ts
- [ ] Create tests/unit/domain/opportunity/repository.test.ts
- [ ] Create src/domain/opportunity/index.ts
- [ ] Verify all tests pass

### 4.2 Opportunity Matching Service
- [ ] Create src/services/opportunities/opportunity-generator.ts
- [ ] Implement OpportunityGenerator class
- [ ] Implement generateFromEvent() method
- [ ] Implement generateFromContact() method
- [ ] Implement processNewContacts() method
- [ ] Implement processRecentEvents() method
- [ ] Implement runFullScan() method
- [ ] Create src/services/opportunities/opportunity-scorer.ts
- [ ] Implement OpportunityScorer class
- [ ] Implement calculateScore() method
- [ ] Implement rankOpportunities() method
- [ ] Implement filterByThreshold() method
- [ ] Create src/services/opportunities/index.ts
- [ ] Create tests/unit/services/opportunities/opportunity-generator.test.ts
- [ ] Create tests/unit/services/opportunities/opportunity-scorer.test.ts
- [ ] Create tests/integration/services/opportunities/opportunity-generator.test.ts
- [ ] Verify all tests pass

### 4.3 Alert Generation
- [ ] Create src/services/alerts/alert-types.ts
- [ ] Define Alert interface
- [ ] Define AlertType and AlertPriority types
- [ ] Define AlertDetails interface
- [ ] Define AlertDigest interface
- [ ] Create src/services/alerts/alert-builder.ts
- [ ] Implement AlertBuilder class
- [ ] Implement fromOpportunity() method
- [ ] Implement buildDigest() method
- [ ] Implement formatAlertTitle() method
- [ ] Implement determinePriority() method
- [ ] Create src/services/alerts/alert-templates.ts
- [ ] Implement TextAlertTemplate
- [ ] Implement HtmlAlertTemplate
- [ ] Implement MarkdownAlertTemplate
- [ ] Implement DigestHtmlTemplate
- [ ] Create src/services/alerts/alert-service.ts
- [ ] Implement AlertService class
- [ ] Implement generateAlertsForNewOpportunities() method
- [ ] Implement generateDailyDigest() method
- [ ] Implement generateWeeklyDigest() method
- [ ] Create tests/unit/services/alerts/alert-builder.test.ts
- [ ] Create tests/unit/services/alerts/alert-templates.test.ts
- [ ] Create src/services/alerts/index.ts
- [ ] Verify all tests pass

### 4.4 Email Notification Delivery
- [ ] Install resend
- [ ] Create src/config/email.ts
- [ ] Define email configuration
- [ ] Create src/services/notifications/email-sender.ts
- [ ] Implement EmailSender class
- [ ] Implement send() method
- [ ] Implement sendBatch() method
- [ ] Implement MockEmailSender for testing
- [ ] Create src/services/notifications/notification-service.ts
- [ ] Implement NotificationService class
- [ ] Implement sendAlert() method
- [ ] Implement sendPendingAlerts() method
- [ ] Implement sendDailyDigest() method
- [ ] Implement sendWeeklyDigest() method
- [ ] Create src/services/notifications/scheduler.ts
- [ ] Implement NotificationScheduler class
- [ ] Update .env.example with email config
- [ ] Create tests/unit/services/notifications/email-sender.test.ts
- [ ] Create tests/unit/services/notifications/notification-service.test.ts
- [ ] Create src/services/notifications/index.ts
- [ ] Verify all tests pass

---

## Phase 5: Tracking & Reporting

### 5.1 Referral Tracking Model
- [ ] Create src/db/schema/tracking.ts
- [ ] Define referral_tracking table
- [ ] Create indexes
- [ ] Create src/domain/tracking/types.ts
- [ ] Define ReferralOutcome type
- [ ] Define ReferralTracking interface
- [ ] Define CreateReferralInput interface
- [ ] Create src/domain/tracking/repository.ts
- [ ] Implement TrackingRepository class
- [ ] Implement create() method
- [ ] Implement findById() method
- [ ] Implement findByContact() method
- [ ] Implement findByMember() method
- [ ] Implement findPending() method
- [ ] Implement findRequiringFollowUp() method
- [ ] Implement updateOutcome() method
- [ ] Implement setFollowUpDate() method
- [ ] Implement getStatsForMember() method
- [ ] Implement getCrossReferralStats() method
- [ ] Update src/db/schema/index.ts
- [ ] Create tests/unit/domain/tracking/repository.test.ts
- [ ] Create src/domain/tracking/index.ts
- [ ] Verify all tests pass

### 5.2 Reporting Service
- [ ] Create src/services/reporting/metrics-calculator.ts
- [ ] Implement MetricsCalculator class
- [ ] Implement getQuarterlyMetrics() method
- [ ] Implement getMemberEngagement() method
- [ ] Implement getAllMemberEngagement() method
- [ ] Implement getCrossReferralMatrix() method
- [ ] Implement getOpportunityFunnel() method
- [ ] Create src/services/reporting/report-generator.ts
- [ ] Implement ReportGenerator class
- [ ] Implement generateQuarterlyReport() method
- [ ] Implement generateMemberReport() method
- [ ] Implement generateEngagementSummary() method
- [ ] Create src/services/reporting/report-formatter.ts
- [ ] Implement formatQuarterlyReportMarkdown()
- [ ] Implement formatQuarterlyReportHtml()
- [ ] Implement formatMemberReportMarkdown()
- [ ] Create scripts/generate-report.ts
- [ ] Add npm scripts for reports
- [ ] Create tests/unit/services/reporting/metrics-calculator.test.ts
- [ ] Create tests/unit/services/reporting/report-generator.test.ts
- [ ] Create src/services/reporting/index.ts
- [ ] Verify all tests pass

### 5.3 CLI and API Endpoints
- [ ] Install fastify and commander
- [ ] Create src/cli/index.ts
- [ ] Implement CLI commands (sync, import, scrape, scan, alerts, report, referral)
- [ ] Create src/api/server.ts
- [ ] Create src/api/routes/members.ts
- [ ] Create src/api/routes/contacts.ts
- [ ] Create src/api/routes/opportunities.ts
- [ ] Create src/api/routes/referrals.ts
- [ ] Create src/api/routes/reports.ts
- [ ] Create src/api/index.ts
- [ ] Update package.json scripts
- [ ] Create src/index.ts main entry
- [ ] Create tests/integration/api/members.test.ts
- [ ] Create tests/integration/cli/commands.test.ts
- [ ] Verify all tests pass

---

## Phase 6: Wiring Everything Together

### 6.1 Application Bootstrap and Configuration
- [ ] Create src/container.ts
- [ ] Define Container interface
- [ ] Implement createContainer() function
- [ ] Implement destroyContainer() function
- [ ] Create src/app.ts
- [ ] Implement Application class
- [ ] Implement initialize() method
- [ ] Implement runSync() method
- [ ] Implement runScan() method
- [ ] Implement runAlerts() method
- [ ] Implement runDigest() method
- [ ] Implement shutdown() method
- [ ] Create src/main.ts
- [ ] Update src/cli/index.ts to use Application
- [ ] Update src/api/server.ts to use Container
- [ ] Create scripts/dev.ts
- [ ] Create tests/integration/app.test.ts
- [ ] Update package.json scripts
- [ ] Verify all tests pass

### 6.2 Job Scheduler and Background Tasks
- [ ] Install node-cron
- [ ] Create src/jobs/job-types.ts
- [ ] Define Job interface
- [ ] Define JobResult interface
- [ ] Create src/jobs/job-registry.ts
- [ ] Implement JobRegistry class
- [ ] Create src/jobs/job-scheduler.ts
- [ ] Implement JobScheduler class
- [ ] Implement start() method
- [ ] Implement stop() method
- [ ] Implement runJobNow() method
- [ ] Create src/jobs/definitions/index.ts
- [ ] Define nexcoSync job
- [ ] Define opportunityScan job
- [ ] Define dailyDigest job
- [ ] Define weeklyDigest job
- [ ] Define followUpCheck job
- [ ] Implement registerDefaultJobs()
- [ ] Update src/app.ts with scheduler
- [ ] Create src/api/routes/jobs.ts
- [ ] Create tests/unit/jobs/job-scheduler.test.ts
- [ ] Create src/jobs/index.ts
- [ ] Verify all tests pass

### 6.3 Error Handling and Logging
- [ ] Install pino and pino-pretty
- [ ] Create src/utils/logger.ts
- [ ] Configure pino logger
- [ ] Implement createLogger()
- [ ] Implement createChildLogger()
- [ ] Create src/utils/errors.ts
- [ ] Define AppError class
- [ ] Define ValidationError class
- [ ] Define NotFoundError class
- [ ] Define DatabaseError class
- [ ] Define ScraperError class
- [ ] Define RateLimitError class
- [ ] Create src/utils/error-handler.ts
- [ ] Implement ErrorHandler class
- [ ] Implement createErrorMiddleware()
- [ ] Update services to use logger
- [ ] Update src/api/server.ts with logging
- [ ] Update job scheduler with logging
- [ ] Create src/utils/retry.ts
- [ ] Implement retry() function
- [ ] Create tests/unit/utils/error-handler.test.ts
- [ ] Create tests/unit/utils/retry.test.ts
- [ ] Update .env.example
- [ ] Verify all tests pass

### 6.4 Integration Tests and Final Verification
- [ ] Create tests/integration/full-flow.test.ts
- [ ] Test complete referral workflow
- [ ] Create tests/integration/scraper-flow.test.ts
- [ ] Test scraper integration
- [ ] Create tests/integration/api-flow.test.ts
- [ ] Test API endpoints together
- [ ] Create tests/integration/job-flow.test.ts
- [ ] Test job execution
- [ ] Create scripts/verify-setup.ts
- [ ] Add npm script "verify"
- [ ] Create scripts/demo.ts
- [ ] Add npm script "demo"
- [ ] Update README.md
- [ ] Create docker-compose.yml (optional)
- [ ] Update package.json with final scripts
- [ ] Create GitHub Actions workflow (optional)
- [ ] Run full test suite
- [ ] Verify all systems operational

---

## Final Checklist

- [ ] All unit tests passing
- [ ] All integration tests passing
- [ ] Linting passes with no errors
- [ ] Build completes successfully
- [ ] Database migrations run cleanly
- [ ] Seed data populates correctly
- [ ] CLI commands work
- [ ] API endpoints respond correctly
- [ ] Email notifications send (test mode)
- [ ] Job scheduler runs
- [ ] Documentation complete
- [ ] Demo script works
- [ ] Verify script passes

---

## Notes

- Mark items with `[x]` when completed
- Add date and any notes next to completed items
- Track blockers or issues in comments below each section
- Update this file as requirements evolve

---

*Generated: January 18, 2026*
*Project: BB-NexcoReferralAutomation*
