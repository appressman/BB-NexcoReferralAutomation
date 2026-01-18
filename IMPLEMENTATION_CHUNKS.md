# Implementation Chunks

## Round 1: High-Level Phases

### Phase 1: Foundation (Chunks 1-4)
- Project scaffolding
- Database setup
- Core domain models
- Basic CRUD operations

### Phase 2: Data Ingestion (Chunks 5-8)
- LinkedIn scraper
- neXco scraper
- Contact import
- Data normalization

### Phase 3: Trigger Detection (Chunks 9-11)
- Keyword matching
- Event detection
- Trigger rules engine

### Phase 4: Alerts & Output (Chunks 12-14)
- Opportunity matching
- Alert generation
- Notification delivery

### Phase 5: Tracking (Chunks 15-16)
- Referral tracking
- Reporting dashboard

---

## Round 2: Breaking Phases into Chunks

### Chunk 1: Project Scaffolding
- Initialize Node.js/TypeScript project
- Configure Vitest for testing
- Set up ESLint/Prettier
- Create folder structure

### Chunk 2: Database Foundation
- Install and configure Drizzle ORM
- Set up SQLite for development
- Create migration system
- Database connection utilities

### Chunk 3: Member Domain
- Member schema definition
- Member repository (CRUD)
- Referral criteria schema
- Member validation

### Chunk 4: Contact Domain
- Contact schema definition
- Contact repository (CRUD)
- Contact event schema
- Contact deduplication logic

### Chunk 5: LinkedIn Scraper Core
- Puppeteer setup
- Login prompt dismissal handler
- Profile page parser
- Rate limiting

### Chunk 6: LinkedIn Data Extraction
- Profile data extraction
- Job history parsing
- Skills and interests extraction
- Data normalization

### Chunk 7: neXco Scraper
- Chapter page scraper
- Member profile scraper
- Data mapping to Member model
- Incremental updates

### Chunk 8: Contact Import System
- CSV import parser
- Field mapping configuration
- Validation and error handling
- Deduplication on import

### Chunk 9: Keyword Matching Engine
- Text tokenization
- Keyword matching algorithm
- Relevance scoring
- Match result formatting

### Chunk 10: Event Detection
- Job change detection
- Milestone detection
- Life event inference
- Event storage

### Chunk 11: Trigger Rules Engine
- Rule definition schema
- Rule evaluation logic
- Member-to-rule mapping
- Trigger scoring

### Chunk 12: Opportunity Matching
- Contact-to-member matching
- Score calculation
- Opportunity creation
- Duplicate opportunity handling

### Chunk 13: Alert Generation
- Alert template system
- Context assembly
- Suggested language generation
- Alert prioritization

### Chunk 14: Notification Delivery
- Email digest composition
- Email sending service
- Webhook integration
- Notification scheduling

### Chunk 15: Referral Tracking
- Referral record schema
- Status tracking
- Outcome recording
- History queries

### Chunk 16: Reporting
- Quarterly metrics calculation
- Member engagement stats
- Cross-referral analysis
- Dashboard API endpoints

---

## Round 3: Chunks into Steps

### Chunk 1: Project Scaffolding
1.1. Create package.json with TypeScript dependencies
1.2. Configure tsconfig.json
1.3. Set up Vitest configuration
1.4. Configure ESLint and Prettier
1.5. Create folder structure (src/, tests/, scripts/)
1.6. Create entry point and verify build

### Chunk 2: Database Foundation
2.1. Install Drizzle ORM and better-sqlite3
2.2. Create database configuration module
2.3. Create Drizzle config file
2.4. Set up migration scripts
2.5. Create database connection utility
2.6. Write connection tests

### Chunk 3: Member Domain
3.1. Define members table schema
3.2. Define referral_criteria table schema
3.3. Define trigger_events table schema
3.4. Create Member type definitions
3.5. Create member repository with create/read
3.6. Add update/delete to member repository
3.7. Create member validation utilities
3.8. Write member repository tests
3.9. Create seed script with NOVA Core members

### Chunk 4: Contact Domain
4.1. Define contacts table schema
4.2. Define contact_events table schema
4.3. Create Contact type definitions
4.4. Create contact repository with create/read
4.5. Add update/delete to contact repository
4.6. Create contact search functionality
4.7. Implement contact deduplication logic
4.8. Write contact repository tests

### Chunk 5: LinkedIn Scraper Core
5.1. Install Puppeteer
5.2. Create browser management utility
5.3. Implement login prompt detection
5.4. Implement login prompt dismissal
5.5. Create page navigation utilities
5.6. Implement rate limiting
5.7. Write scraper core tests

### Chunk 6: LinkedIn Data Extraction
6.1. Create profile page selectors
6.2. Extract basic profile info (name, headline, location)
6.3. Extract about/summary section
6.4. Extract experience/job history
6.5. Extract skills and endorsements
6.6. Normalize extracted data to Contact model
6.7. Write extraction tests with mock HTML

### Chunk 7: neXco Scraper
7.1. Create neXco page selectors
7.2. Scrape chapter member list
7.3. Scrape individual member profiles
7.4. Extract referral criteria text
7.5. Map to Member model
7.6. Implement incremental sync
7.7. Write neXco scraper tests

### Chunk 8: Contact Import System
8.1. Create CSV parser utility
8.2. Define field mapping schema
8.3. Implement field mapping logic
8.4. Add validation with error collection
8.5. Integrate deduplication
8.6. Create import CLI command
8.7. Write import tests

### Chunk 9: Keyword Matching Engine
9.1. Create text preprocessing utilities
9.2. Implement keyword tokenization
9.3. Create keyword matching algorithm
9.4. Implement relevance scoring
9.5. Format match results
9.6. Write keyword matching tests

### Chunk 10: Event Detection
10.1. Define event types enum
10.2. Create job change detector
10.3. Create milestone detector
10.4. Create life event inferrer
10.5. Store detected events
10.6. Write event detection tests

### Chunk 11: Trigger Rules Engine
11.1. Define rule schema
11.2. Create rule parser
11.3. Implement rule evaluator
11.4. Map members to rules
11.5. Calculate trigger scores
11.6. Write rules engine tests

### Chunk 12: Opportunity Matching
12.1. Define referral_opportunities table
12.2. Create matching algorithm
12.3. Calculate match scores
12.4. Create opportunity repository
12.5. Handle duplicate opportunities
12.6. Write matching tests

### Chunk 13: Alert Generation
13.1. Create alert templates
13.2. Assemble alert context
13.3. Generate suggested language
13.4. Prioritize alerts
13.5. Write alert generation tests

### Chunk 14: Notification Delivery
14.1. Create email template renderer
14.2. Implement email digest composer
14.3. Set up email sending (Resend/SendGrid)
14.4. Create webhook sender
14.5. Implement notification scheduler
14.6. Write notification tests

### Chunk 15: Referral Tracking
15.1. Define referral_tracking table
15.2. Create referral repository
15.3. Implement status updates
15.4. Record outcomes
15.5. Query referral history
15.6. Write tracking tests

### Chunk 16: Reporting
16.1. Create quarterly metrics queries
16.2. Calculate member engagement stats
16.3. Analyze cross-referral patterns
16.4. Create API endpoints
16.5. Write reporting tests

---

## Round 4: Refinement - Right-Sizing Steps

After review, some steps need further breakdown and some can be combined:

### Adjustments Made:
- Combined simple schema definitions (one step per domain)
- Split complex scrapers into more granular steps
- Ensured each step produces testable output
- Added integration points between chunks

See PROMPTS.md for the final right-sized implementation prompts.
