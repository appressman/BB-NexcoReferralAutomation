# Implementation Prompts for NOVA Core Referral Automation

This document contains step-by-step prompts for a code-generating LLM to implement the referral automation system using test-driven development.

Each prompt is self-contained and builds upon previous work. Follow them in order.

---

## Phase 1: Foundation

---

### Prompt 1.1: Initialize TypeScript Project

```text
Create a new TypeScript Node.js project for a referral automation system.

Requirements:
1. Create package.json with:
   - name: "nexco-referral-automation"
   - type: "module" (ESM)
   - Node.js engine: ">=20.0.0"
   - Scripts: "build", "test", "test:watch", "lint", "format"

2. Install dependencies:
   - typescript (dev)
   - @types/node (dev)
   - vitest (dev)
   - eslint (dev)
   - @typescript-eslint/parser (dev)
   - @typescript-eslint/eslint-plugin (dev)
   - prettier (dev)
   - eslint-config-prettier (dev)

3. Create tsconfig.json with:
   - target: "ES2022"
   - module: "NodeNext"
   - moduleResolution: "NodeNext"
   - strict: true
   - outDir: "./dist"
   - rootDir: "./src"
   - declaration: true
   - esModuleInterop: true
   - skipLibCheck: true

4. Create folder structure:
   src/
     index.ts
     config/
     db/
     domain/
     services/
     utils/
   tests/
     unit/
     integration/
   scripts/

5. Create a minimal src/index.ts that exports a version string.

6. Create a test in tests/unit/index.test.ts that verifies the version export.

7. Ensure "npm run build" compiles successfully and "npm test" passes.

Output all files with their complete contents.
```

---

### Prompt 1.2: Configure Vitest and ESLint

```text
Configure Vitest and ESLint for the TypeScript project.

Current project structure:
- package.json exists with vitest and eslint installed
- tsconfig.json configured for ESM
- src/ and tests/ folders exist

Requirements:

1. Create vitest.config.ts with:
   - Test environment: node
   - Include pattern: tests/**/*.test.ts
   - Coverage provider: v8
   - Coverage reporter: text, html
   - Global test timeout: 10000ms
   - Setup file for common test utilities

2. Create tests/setup.ts with:
   - Any global test setup needed
   - Helper function to create test fixtures
   - Export a function clearTestDatabase() (stub for now)

3. Create eslint.config.js (flat config format) with:
   - TypeScript parser
   - Recommended rules
   - Prettier integration
   - Custom rules:
     - no-console: warn
     - @typescript-eslint/explicit-function-return-type: error
     - @typescript-eslint/no-unused-vars: error

4. Create .prettierrc with:
   - semi: true
   - singleQuote: true
   - tabWidth: 2
   - trailingComma: "es5"
   - printWidth: 100

5. Create .prettierignore and .eslintignore excluding:
   - node_modules
   - dist
   - coverage

6. Update package.json scripts if needed.

7. Create a sample utility function in src/utils/strings.ts:
   - Function: capitalize(str: string): string
   - Returns string with first letter capitalized

8. Create test in tests/unit/utils/strings.test.ts:
   - Test capitalize with various inputs
   - Test empty string handling
   - Test already capitalized strings

Verify "npm run lint" passes and "npm test" passes.

Output all files with their complete contents.
```

---

### Prompt 1.3: Database Setup with Drizzle ORM

```text
Set up SQLite database with Drizzle ORM for the referral automation system.

Current project has TypeScript configured with Vitest testing.

Requirements:

1. Install dependencies:
   - drizzle-orm
   - better-sqlite3
   - @types/better-sqlite3 (dev)
   - drizzle-kit (dev)
   - dotenv

2. Create src/config/env.ts:
   - Load environment variables with dotenv
   - Export typed config object with:
     - DATABASE_URL: string (default: "./data/referrals.db")
     - NODE_ENV: 'development' | 'production' | 'test'
   - Validate required vars exist

3. Create src/db/connection.ts:
   - Function: createDatabase(url?: string): BetterSqlite3Database
   - Handle test database separately (use :memory: or test-specific file)
   - Export a singleton db instance for production use
   - Export createTestDatabase() for tests

4. Create drizzle.config.ts:
   - Schema path: src/db/schema/*
   - Output: drizzle/migrations
   - Driver: better-sqlite3
   - Database URL from env

5. Create src/db/schema/index.ts:
   - Export placeholder (we'll add tables in next steps)

6. Create src/db/index.ts:
   - Re-export connection utilities
   - Re-export schema

7. Add npm scripts:
   - "db:generate": "drizzle-kit generate"
   - "db:migrate": "drizzle-kit migrate"
   - "db:studio": "drizzle-kit studio"

8. Create .env.example with:
   - DATABASE_URL=./data/referrals.db
   - NODE_ENV=development

9. Add to .gitignore:
   - .env
   - data/
   - *.db

10. Create tests/unit/db/connection.test.ts:
    - Test createTestDatabase returns a valid connection
    - Test can execute simple query
    - Test cleanup works

Verify "npm test" passes and database can be created.

Output all files with their complete contents.
```

---

### Prompt 1.4: Member Schema and Types

```text
Create the Member domain schema and TypeScript types for storing referral network members.

Current project has Drizzle ORM configured with SQLite.

Requirements:

1. Create src/db/schema/members.ts with Drizzle schema:

   members table:
   - id: text (primary key, UUID)
   - name: text (not null)
   - businessName: text (not null)
   - profession: text (not null)
   - industry: text
   - linkedInUrl: text
   - website: text
   - email: text
   - phone: text
   - location: text
   - chapterRole: text
   - profileUrl: text (neXco profile URL)
   - createdAt: integer (Unix timestamp, default now)
   - updatedAt: integer (Unix timestamp, default now)

   referral_criteria table:
   - id: text (primary key, UUID)
   - memberId: text (foreign key to members, not null)
   - keywords: text (JSON array stored as string)
   - businessSizeMin: integer
   - businessSizeMax: integer
   - employeeCountMin: integer
   - employeeCountMax: integer
   - targetDemographics: text (JSON array)
   - referralLanguage: text
   - createdAt: integer
   - updatedAt: integer

   trigger_definitions table:
   - id: text (primary key, UUID)
   - memberId: text (foreign key)
   - triggerType: text (enum: job_change, company_milestone, life_event, keyword_match, age_based)
   - description: text (not null)
   - keywords: text (JSON array, nullable)
   - ageMin: integer
   - ageMax: integer
   - priority: integer (default 1)
   - isActive: integer (boolean, default 1)
   - createdAt: integer
   - updatedAt: integer

2. Create src/domain/member/types.ts:
   - Export Member interface (matches DB but with proper types)
   - Export ReferralCriteria interface
   - Export TriggerDefinition interface
   - Export TriggerType as union type
   - Export CreateMemberInput (omit id, timestamps)
   - Export UpdateMemberInput (partial, omit id)

3. Create src/domain/member/validation.ts:
   - Function: validateMember(input: unknown): CreateMemberInput
   - Function: validateReferralCriteria(input: unknown): ReferralCriteria
   - Throw descriptive errors for invalid data
   - Use type guards

4. Update src/db/schema/index.ts to export member schemas

5. Create tests/unit/domain/member/validation.test.ts:
   - Test validateMember with valid input
   - Test validateMember throws on missing required fields
   - Test validateMember throws on invalid types
   - Test validateReferralCriteria with keywords array

6. Run migration to create tables:
   - Ensure drizzle-kit generate works
   - Verify tables are created correctly

Output all files with their complete contents.
```

---

### Prompt 1.5: Member Repository

```text
Create the Member repository for CRUD operations on members and their referral criteria.

Current project has:
- Drizzle ORM with SQLite configured
- Member schema with members, referral_criteria, trigger_definitions tables
- Member types and validation utilities

Requirements:

1. Create src/domain/member/repository.ts:

   Export class MemberRepository:

   constructor(db: BetterSqlite3Database)

   Methods:
   - create(input: CreateMemberInput): Promise<Member>
     - Generate UUID for id
     - Set timestamps
     - Insert into members table
     - Return created member

   - findById(id: string): Promise<Member | null>
     - Query by id
     - Return null if not found

   - findByName(name: string): Promise<Member | null>
     - Query by exact name match

   - findAll(): Promise<Member[]>
     - Return all members ordered by name

   - update(id: string, input: UpdateMemberInput): Promise<Member>
     - Update only provided fields
     - Update updatedAt timestamp
     - Throw if member not found
     - Return updated member

   - delete(id: string): Promise<void>
     - Delete member and cascade to criteria/triggers
     - Throw if member not found

   - setReferralCriteria(memberId: string, criteria: Omit<ReferralCriteria, 'id' | 'memberId' | 'createdAt' | 'updatedAt'>): Promise<ReferralCriteria>
     - Upsert referral criteria for member
     - Return created/updated criteria

   - getReferralCriteria(memberId: string): Promise<ReferralCriteria | null>
     - Get criteria for member

   - addTriggerDefinition(memberId: string, trigger: Omit<TriggerDefinition, 'id' | 'memberId' | 'createdAt' | 'updatedAt'>): Promise<TriggerDefinition>
     - Add trigger to member

   - getTriggerDefinitions(memberId: string): Promise<TriggerDefinition[]>
     - Get all triggers for member

   - deleteTriggerDefinition(id: string): Promise<void>
     - Delete specific trigger

2. Create src/utils/uuid.ts:
   - Function: generateId(): string
   - Use crypto.randomUUID()

3. Create src/utils/timestamp.ts:
   - Function: now(): number (returns Unix timestamp)
   - Function: toDate(timestamp: number): Date
   - Function: fromDate(date: Date): number

4. Create tests/unit/domain/member/repository.test.ts:
   - Use createTestDatabase() for isolated tests
   - Test create() returns member with generated id
   - Test findById() returns member
   - Test findById() returns null for non-existent
   - Test findByName() works
   - Test findAll() returns ordered list
   - Test update() modifies fields
   - Test update() throws for non-existent
   - Test delete() removes member
   - Test setReferralCriteria() creates criteria
   - Test setReferralCriteria() updates existing
   - Test getReferralCriteria() returns criteria
   - Test addTriggerDefinition() adds trigger
   - Test getTriggerDefinitions() returns triggers

5. Create src/domain/member/index.ts:
   - Re-export types, repository, validation

Each test should:
- Set up fresh database
- Clean up after
- Be independent of other tests

Output all files with their complete contents.
```

---

### Prompt 1.6: Contact Schema and Types

```text
Create the Contact domain schema and types for storing network contacts.

Current project has:
- Drizzle ORM configured
- Member domain complete with repository

Requirements:

1. Create src/db/schema/contacts.ts with Drizzle schema:

   contacts table:
   - id: text (primary key, UUID)
   - name: text (not null)
   - firstName: text
   - lastName: text
   - email: text
   - phone: text
   - company: text
   - jobTitle: text
   - linkedInId: text (unique, nullable - LinkedIn member ID)
   - linkedInUrl: text
   - estimatedBirthYear: integer
   - location: text
   - source: text (not null, enum: linkedin, crm, manual, news, nexco)
   - sourceId: text (ID in source system)
   - metadata: text (JSON object)
   - lastInteractionAt: integer
   - createdAt: integer
   - updatedAt: integer

   contact_events table:
   - id: text (primary key, UUID)
   - contactId: text (foreign key, not null)
   - eventType: text (not null, enum: job_change, promotion, company_news, birthday, anniversary, post, milestone, custom)
   - eventDate: integer (not null)
   - title: text
   - description: text
   - rawData: text (JSON)
   - source: text
   - detectedAt: integer (not null)
   - createdAt: integer

   Create indexes:
   - contacts.linkedInId (unique)
   - contacts.email
   - contacts.source
   - contact_events.contactId
   - contact_events.eventType

2. Create src/domain/contact/types.ts:
   - Export ContactSource union type
   - Export EventType union type
   - Export Contact interface
   - Export ContactEvent interface
   - Export CreateContactInput
   - Export UpdateContactInput
   - Export CreateContactEventInput

3. Create src/domain/contact/validation.ts:
   - Function: validateContact(input: unknown): CreateContactInput
   - Function: validateContactEvent(input: unknown): CreateContactEventInput
   - Validate source is valid enum value
   - Validate email format if provided
   - Validate LinkedIn URL format if provided

4. Update src/db/schema/index.ts to export contact schemas

5. Create tests/unit/domain/contact/validation.test.ts:
   - Test validateContact with valid input
   - Test validateContact with all optional fields
   - Test validateContact throws on invalid source
   - Test validateContact throws on invalid email format
   - Test validateContactEvent with valid input

Output all files with their complete contents.
```

---

### Prompt 1.7: Contact Repository

```text
Create the Contact repository for CRUD operations and deduplication.

Current project has:
- Contact schema with contacts and contact_events tables
- Contact types and validation
- Member repository as reference pattern

Requirements:

1. Create src/domain/contact/repository.ts:

   Export class ContactRepository:

   constructor(db: BetterSqlite3Database)

   Methods:
   - create(input: CreateContactInput): Promise<Contact>
     - Generate UUID
     - Set timestamps
     - Store metadata as JSON string
     - Return created contact

   - findById(id: string): Promise<Contact | null>

   - findByLinkedInId(linkedInId: string): Promise<Contact | null>

   - findByEmail(email: string): Promise<Contact | null>

   - findByName(name: string): Promise<Contact[]>
     - Return all contacts matching name (case-insensitive partial match)

   - search(query: { name?: string, company?: string, source?: ContactSource, limit?: number }): Promise<Contact[]>
     - Flexible search with optional filters
     - Default limit 50

   - findAll(options?: { limit?: number, offset?: number, source?: ContactSource }): Promise<Contact[]>

   - update(id: string, input: UpdateContactInput): Promise<Contact>

   - delete(id: string): Promise<void>

   - findDuplicates(contact: CreateContactInput): Promise<Contact[]>
     - Find potential duplicates by:
       - Exact linkedInId match
       - Exact email match
       - Similar name + company combination
     - Return matches sorted by confidence

   - upsertByLinkedIn(input: CreateContactInput & { linkedInId: string }): Promise<{ contact: Contact, created: boolean }>
     - If linkedInId exists, update
     - Otherwise create
     - Return whether created or updated

   - addEvent(contactId: string, event: CreateContactEventInput): Promise<ContactEvent>
     - Add event to contact
     - Set detectedAt to now if not provided

   - getEvents(contactId: string, options?: { type?: EventType, limit?: number }): Promise<ContactEvent[]>
     - Get events for contact
     - Filter by type if provided
     - Order by eventDate descending

   - getRecentEvents(options?: { since?: number, type?: EventType, limit?: number }): Promise<Array<ContactEvent & { contact: Contact }>>
     - Get recent events across all contacts
     - Join with contact data
     - Filter by detection date

2. Create src/domain/contact/deduplication.ts:
   - Function: normalizeContactName(name: string): string
     - Lowercase, trim, remove extra spaces
     - Handle common name variations

   - Function: calculateNameSimilarity(name1: string, name2: string): number
     - Return 0-1 similarity score
     - Use simple token matching for now

   - Function: isDuplicateCandidate(a: Contact, b: CreateContactInput): { isDuplicate: boolean, confidence: number, reason: string }
     - Check linkedInId exact match (confidence: 1.0)
     - Check email exact match (confidence: 0.95)
     - Check name + company match (confidence: 0.8)
     - Check similar name (confidence: 0.5)

3. Create tests/unit/domain/contact/repository.test.ts:
   - Test create() returns contact with id
   - Test findById() returns contact
   - Test findByLinkedInId() works
   - Test findByEmail() works
   - Test findByName() returns partial matches
   - Test search() with various filters
   - Test update() modifies fields
   - Test delete() removes contact
   - Test findDuplicates() finds by linkedInId
   - Test findDuplicates() finds by email
   - Test upsertByLinkedIn() creates new
   - Test upsertByLinkedIn() updates existing
   - Test addEvent() adds event
   - Test getEvents() returns events

4. Create tests/unit/domain/contact/deduplication.test.ts:
   - Test normalizeContactName with various inputs
   - Test calculateNameSimilarity with exact match
   - Test calculateNameSimilarity with partial match
   - Test isDuplicateCandidate with linkedInId match
   - Test isDuplicateCandidate with email match
   - Test isDuplicateCandidate with name+company match

5. Create src/domain/contact/index.ts:
   - Re-export types, repository, validation, deduplication

Output all files with their complete contents.
```

---

### Prompt 1.8: Seed NOVA Core Member Data

```text
Create a seed script to populate the database with NOVA Core chapter members from the specification.

Current project has:
- Member repository with full CRUD
- Contact repository with full CRUD
- Database connection utilities

Requirements:

1. Create src/db/seeds/nova-core-members.ts:

   Export const NOVA_CORE_MEMBERS array with all 15 members:

   Each member object should include:
   - name
   - businessName
   - profession
   - industry
   - linkedInUrl (if available)
   - website
   - location
   - chapterRole (if applicable: President, Vice President, etc.)
   - profileUrl (neXco profile URL)

   Members to include:
   1. Albert Wu - Raymond James, Financial Advisor
   2. Bettina Lawton - Lawton Legacy Planning, Estate Planning Attorney
   3. Luanne Lee - Your College Planning Coach
   4. Evelyn Grieve - Friends of Fairfax County Animal Shelter
   5. Suzanne Parisi - Century 21 Redwood Realty
   6. Adam Pressman - LeaderShipShape, Business Coach
   7. Brian Wobensmith - Bastion Wealth Group
   8. Christine Hissong - Positive Pathways, Family Law
   9. Daniel Lyon - Lyon Legal, Business Attorney
   10. Jasleen Sethi - M&T Bank
   11. Karin Arnette - Karin's Custom Images
   12. Leigh Hewartson - PRIDE Settlement and Escrow
   13. Lex Harrison - Atlantic Coast Mortgage
   14. Paul "Pauly Dee" Diaz - The Diaz Financial Group
   15. Seth McGuire - Goosehead Insurance

2. Create src/db/seeds/nova-core-criteria.ts:

   Export const MEMBER_REFERRAL_CRITERIA map:
   - Key: member name
   - Value: referral criteria object

   Include for each member:
   - keywords: string[] (search terms that indicate a referral match)
   - businessSizeMin/Max (if applicable)
   - employeeCountMin/Max (if applicable)
   - targetDemographics: string[]
   - referralLanguage: string (suggested introduction language)

3. Create src/db/seeds/nova-core-triggers.ts:

   Export const MEMBER_TRIGGERS map:
   - Key: member name
   - Value: array of trigger definitions

   Include trigger events like:
   - job_change: new role that indicates need for their service
   - life_event: birth, marriage, turning 65, etc.
   - keyword_match: specific terms in posts or profiles
   - company_milestone: funding, expansion, etc.

4. Create scripts/seed.ts:
   - Import seed data
   - Import repositories
   - Function: seedMembers(db): Promise<void>
     - Clear existing members (optional flag)
     - Insert all members
     - Set referral criteria for each
     - Add trigger definitions for each
     - Log progress

   - Main execution:
     - Connect to database
     - Run seedMembers()
     - Log completion stats

5. Add npm script: "db:seed": "npx tsx scripts/seed.ts"

6. Create tests/integration/seed.test.ts:
   - Test seed script populates all 15 members
   - Test each member has referral criteria
   - Test each member has at least one trigger
   - Verify specific member data is correct

Output all files with their complete contents. Use the actual NOVA Core member data from the specification document.
```

---

## Phase 2: Data Ingestion

---

### Prompt 2.1: Puppeteer Setup and Browser Management

```text
Set up Puppeteer for web scraping with browser management utilities.

Current project has:
- TypeScript Node.js project
- Member and Contact domains
- Database seeded with NOVA Core members

Requirements:

1. Install dependencies:
   - puppeteer
   - @types/puppeteer (if needed)

2. Create src/services/scraper/browser.ts:

   Export class BrowserManager:

   private browser: Browser | null
   private options: BrowserOptions

   constructor(options?: Partial<BrowserOptions>)

   interface BrowserOptions:
   - headless: boolean (default: true)
   - slowMo: number (default: 0, ms between actions)
   - timeout: number (default: 30000)
   - userAgent: string (default: realistic Chrome UA)
   - viewport: { width: number, height: number }

   Methods:
   - async launch(): Promise<Browser>
     - Launch browser with options
     - Store reference
     - Return browser

   - async getPage(): Promise<Page>
     - Create new page
     - Set user agent
     - Set viewport
     - Set default timeout
     - Return page

   - async close(): Promise<void>
     - Close browser if open
     - Clear reference

   - isRunning(): boolean
     - Check if browser is active

3. Create src/services/scraper/rate-limiter.ts:

   Export class RateLimiter:

   constructor(options: RateLimitOptions)

   interface RateLimitOptions:
   - requestsPerMinute: number (default: 10)
   - minDelayMs: number (default: 2000)
   - maxDelayMs: number (default: 5000)
   - burstLimit: number (default: 3)

   Methods:
   - async waitForSlot(): Promise<void>
     - Wait until rate limit allows next request
     - Add random jitter between min/max delay
     - Track request timestamps

   - async throttle<T>(fn: () => Promise<T>): Promise<T>
     - Wait for slot
     - Execute function
     - Handle errors
     - Return result

   - getRemainingRequests(): number
     - Return how many requests available in current window

   - reset(): void
     - Clear rate limit state

4. Create src/services/scraper/utils.ts:
   - Function: randomDelay(min: number, max: number): Promise<void>
   - Function: humanLikeDelay(): Promise<void> (100-300ms random)
   - Function: waitForNetworkIdle(page: Page, timeout?: number): Promise<void>
   - Function: safeClick(page: Page, selector: string): Promise<boolean>
   - Function: safeType(page: Page, selector: string, text: string): Promise<boolean>
   - Function: extractText(page: Page, selector: string): Promise<string | null>
   - Function: extractAttribute(page: Page, selector: string, attr: string): Promise<string | null>

5. Create tests/unit/services/scraper/rate-limiter.test.ts:
   - Test RateLimiter respects minimum delay
   - Test RateLimiter tracks requests per minute
   - Test throttle() executes function
   - Test getRemainingRequests() accuracy
   - Test reset() clears state

6. Create tests/unit/services/scraper/browser.test.ts:
   - Test BrowserManager launches browser
   - Test getPage() returns configured page
   - Test close() shuts down browser
   - Test isRunning() returns correct state
   - (Use short timeouts for tests)

7. Create src/services/scraper/index.ts:
   - Re-export browser, rate-limiter, utils

Output all files with their complete contents.
```

---

### Prompt 2.2: LinkedIn Login Prompt Handler

```text
Create a handler to detect and dismiss LinkedIn's login prompts on public profiles.

Current project has:
- Puppeteer BrowserManager
- RateLimiter
- Scraper utilities

Requirements:

1. Create src/services/scraper/linkedin/auth-wall.ts:

   Export class LinkedInAuthWallHandler:

   Methods:
   - async detectAuthWall(page: Page): Promise<AuthWallType | null>
     - Check for various LinkedIn auth prompts
     - Return type of wall detected or null

   - async dismissAuthWall(page: Page): Promise<boolean>
     - Try multiple strategies to dismiss
     - Return true if successfully dismissed
     - Return false if page requires login

   - async waitForContentLoad(page: Page): Promise<boolean>
     - Wait for profile content to be visible
     - Handle loading states
     - Return true if content loaded

   AuthWallType enum:
   - 'modal' - Popup modal asking to sign in
   - 'banner' - Top banner prompt
   - 'full_page' - Full page login requirement
   - 'soft_wall' - Content visible but blurred/limited

   Private methods:
   - async dismissModal(page: Page): Promise<boolean>
     - Find and click X or dismiss button
     - Handle "Not now" or "Maybe later" buttons

   - async dismissBanner(page: Page): Promise<boolean>
     - Find and dismiss top banner

   - async scrollToLoadContent(page: Page): Promise<void>
     - Scroll page to trigger lazy loading
     - Wait between scrolls

2. Create src/services/scraper/linkedin/selectors.ts:

   Export const LINKEDIN_SELECTORS:

   Auth wall selectors:
   - modalContainer: string
   - modalDismissButton: string
   - modalCloseIcon: string
   - bannerDismiss: string
   - authWallOverlay: string
   - signInPrompt: string

   Profile selectors:
   - profileCard: string
   - nameHeading: string
   - headline: string
   - location: string
   - aboutSection: string
   - experienceSection: string
   - experienceItem: string
   - educationSection: string
   - skillsSection: string
   - connectionCount: string

   (Research actual LinkedIn selectors - they use data-* attributes)

3. Create tests/unit/services/scraper/linkedin/auth-wall.test.ts:
   - Mock Page object
   - Test detectAuthWall identifies modal
   - Test detectAuthWall identifies banner
   - Test detectAuthWall returns null when no wall
   - Test dismissModal clicks correct button
   - Test dismissAuthWall tries multiple strategies

Note: LinkedIn changes their DOM frequently. The selectors should be configurable and the code should handle selector failures gracefully.

Output all files with their complete contents.
```

---

### Prompt 2.3: LinkedIn Profile Scraper

```text
Create the LinkedIn profile scraper that extracts public profile data.

Current project has:
- BrowserManager for Puppeteer
- RateLimiter
- LinkedInAuthWallHandler
- LinkedIn selectors

Requirements:

1. Create src/services/scraper/linkedin/profile-scraper.ts:

   Export class LinkedInProfileScraper:

   constructor(options: ScraperOptions)

   interface ScraperOptions:
   - browserManager: BrowserManager
   - rateLimiter: RateLimiter
   - authWallHandler: LinkedInAuthWallHandler
   - maxRetries: number (default: 3)

   Methods:
   - async scrapeProfile(linkedInUrl: string): Promise<LinkedInProfile | null>
     - Validate URL is LinkedIn profile
     - Use rate limiter
     - Navigate to profile
     - Handle auth wall
     - Extract profile data
     - Return structured data or null on failure

   - async scrapeProfiles(urls: string[]): Promise<Map<string, LinkedInProfile | null>>
     - Scrape multiple profiles
     - Respect rate limiting
     - Return map of URL to profile data
     - Continue on individual failures

   interface LinkedInProfile:
   - linkedInUrl: string
   - linkedInId: string | null (extracted from URL)
   - name: string
   - firstName: string | null
   - lastName: string | null
   - headline: string | null
   - location: string | null
   - about: string | null
   - currentCompany: string | null
   - currentTitle: string | null
   - connectionCount: string | null
   - experience: ExperienceEntry[]
   - education: EducationEntry[]
   - skills: string[]
   - scrapedAt: number

   interface ExperienceEntry:
   - title: string
   - company: string
   - location: string | null
   - startDate: string | null
   - endDate: string | null (null = present)
   - description: string | null
   - isCurrent: boolean

   interface EducationEntry:
   - school: string
   - degree: string | null
   - field: string | null
   - startYear: number | null
   - endYear: number | null

   Private methods:
   - extractBasicInfo(page: Page): Promise<Partial<LinkedInProfile>>
   - extractExperience(page: Page): Promise<ExperienceEntry[]>
   - extractEducation(page: Page): Promise<EducationEntry[]>
   - extractSkills(page: Page): Promise<string[]>
   - parseLinkedInId(url: string): string | null
   - validateLinkedInUrl(url: string): boolean

2. Create src/services/scraper/linkedin/data-mapper.ts:

   Export function mapLinkedInToContact(profile: LinkedInProfile): CreateContactInput
   - Map LinkedIn profile to Contact input format
   - Set source to 'linkedin'
   - Set sourceId to linkedInId
   - Combine first/last name if needed
   - Map current experience to company/jobTitle
   - Store full profile in metadata

3. Create src/services/scraper/linkedin/index.ts:
   - Export all LinkedIn scraper components

4. Create tests/unit/services/scraper/linkedin/profile-scraper.test.ts:
   - Mock BrowserManager and Page
   - Test parseLinkedInId extracts ID from URL
   - Test validateLinkedInUrl accepts valid URLs
   - Test validateLinkedInUrl rejects invalid URLs
   - Test mapLinkedInToContact maps fields correctly

5. Create tests/integration/services/scraper/linkedin/profile-scraper.test.ts:
   - Integration test with real browser (mark as slow)
   - Test with a real public LinkedIn profile
   - Verify auth wall handling
   - Verify data extraction
   - Skip in CI environment

Output all files with their complete contents.
```

---

### Prompt 2.4: neXco Profile Scraper

```text
Create a scraper for neXco member profiles to sync member data.

Current project has:
- BrowserManager, RateLimiter, scraper utilities
- LinkedIn scraper as reference
- Member repository

Requirements:

1. Create src/services/scraper/nexco/selectors.ts:

   Export const NEXCO_SELECTORS:
   - chapterMemberList: string
   - memberCard: string
   - memberName: string
   - memberBusiness: string
   - memberProfession: string
   - memberProfileLink: string

   Profile page selectors:
   - profileContainer: string
   - name: string
   - businessName: string
   - profession: string
   - industry: string
   - website: string
   - linkedInUrl: string
   - email: string
   - phone: string
   - location: string
   - bio: string
   - idealClient: string
   - services: string
   - video: string

2. Create src/services/scraper/nexco/chapter-scraper.ts:

   Export class NexcoChapterScraper:

   constructor(options: { browserManager: BrowserManager, rateLimiter: RateLimiter })

   Methods:
   - async scrapeChapterList(chapterUrl: string): Promise<ChapterMemberSummary[]>
     - Navigate to chapter page
     - Extract list of members with basic info
     - Return member summaries with profile URLs

   - async scrapeProfile(profileUrl: string): Promise<NexcoProfile | null>
     - Navigate to profile page
     - Extract full profile data
     - Return structured data

   - async scrapeChapterFull(chapterUrl: string): Promise<NexcoProfile[]>
     - Get chapter list
     - Scrape each profile
     - Return all profiles

   interface ChapterMemberSummary:
   - name: string
   - businessName: string
   - profession: string
   - profileUrl: string

   interface NexcoProfile:
   - profileUrl: string
   - name: string
   - businessName: string
   - profession: string
   - industry: string | null
   - website: string | null
   - linkedInUrl: string | null
   - email: string | null
   - phone: string | null
   - location: string | null
   - bio: string | null
   - idealClient: string | null
   - services: string | null
   - chapterRole: string | null
   - scrapedAt: number

3. Create src/services/scraper/nexco/sync-service.ts:

   Export class NexcoSyncService:

   constructor(options: { scraper: NexcoChapterScraper, memberRepository: MemberRepository })

   Methods:
   - async syncChapter(chapterUrl: string): Promise<SyncResult>
     - Scrape chapter
     - Compare with existing members
     - Update changed members
     - Add new members
     - Return sync statistics

   - async syncMember(profileUrl: string): Promise<{ member: Member, updated: boolean }>
     - Scrape individual profile
     - Find or create member
     - Update if changed
     - Return member and update status

   interface SyncResult:
   - totalScraped: number
   - created: number
   - updated: number
   - unchanged: number
   - errors: string[]

4. Create src/services/scraper/nexco/index.ts:
   - Export all neXco scraper components

5. Create tests/unit/services/scraper/nexco/chapter-scraper.test.ts:
   - Mock page interactions
   - Test parseChapterList extracts members
   - Test parseProfile extracts all fields

6. Create tests/integration/services/scraper/nexco/sync-service.test.ts:
   - Test syncChapter creates members
   - Test syncChapter updates existing
   - Test syncMember handles not found

Output all files with their complete contents.
```

---

### Prompt 2.5: CSV Contact Import

```text
Create a CSV import system for bulk contact import with field mapping.

Current project has:
- Contact repository with CRUD and deduplication
- Validation utilities

Requirements:

1. Install dependencies:
   - csv-parse
   - @types/csv-parse (if needed)

2. Create src/services/import/csv-parser.ts:

   Export class CsvParser:

   Methods:
   - async parse(filePath: string, options?: ParseOptions): Promise<CsvRow[]>
     - Read and parse CSV file
     - Handle encoding
     - Return array of row objects

   - async parseString(csvContent: string, options?: ParseOptions): Promise<CsvRow[]>
     - Parse CSV from string

   interface ParseOptions:
   - delimiter: string (default: ',')
   - hasHeaders: boolean (default: true)
   - skipEmptyLines: boolean (default: true)
   - trim: boolean (default: true)

   type CsvRow = Record<string, string>

3. Create src/services/import/field-mapper.ts:

   Export class FieldMapper:

   constructor(mapping: FieldMapping)

   interface FieldMapping:
   - name: string | string[] (source column(s))
   - email?: string
   - phone?: string
   - company?: string
   - jobTitle?: string
   - linkedInUrl?: string
   - location?: string
   - source?: string (constant value to use)
   - custom?: Record<string, string> (for metadata)

   Methods:
   - mapRow(row: CsvRow): CreateContactInput
     - Apply mapping to transform row to contact
     - Handle multi-column name (first + last)
     - Validate required fields
     - Return contact input

   - mapRows(rows: CsvRow[]): CreateContactInput[]
     - Map all rows
     - Skip invalid rows with logging

   Export function createMappingFromHeaders(headers: string[]): FieldMapping
   - Auto-detect common column names
   - Return suggested mapping

4. Create src/services/import/contact-importer.ts:

   Export class ContactImporter:

   constructor(options: { contactRepository: ContactRepository, deduplicateOnImport: boolean })

   Methods:
   - async importFromCsv(filePath: string, mapping: FieldMapping): Promise<ImportResult>
     - Parse CSV
     - Map to contacts
     - Check for duplicates if enabled
     - Insert or update contacts
     - Return results

   - async importContacts(contacts: CreateContactInput[]): Promise<ImportResult>
     - Import array of contacts
     - Handle duplicates
     - Return results

   interface ImportResult:
   - total: number
   - imported: number
   - duplicates: number
   - errors: ImportError[]

   interface ImportError:
   - row: number
   - field: string
   - message: string
   - data: Record<string, string>

5. Create scripts/import-contacts.ts:
   - CLI script to import contacts from CSV
   - Arguments: file path, mapping file (optional)
   - Show progress and results
   - Add npm script: "import:contacts"

6. Create tests/unit/services/import/csv-parser.test.ts:
   - Test parse with simple CSV
   - Test parse with various delimiters
   - Test parseString works
   - Test handles empty lines
   - Test handles quoted fields

7. Create tests/unit/services/import/field-mapper.test.ts:
   - Test mapRow with complete mapping
   - Test mapRow handles multi-column name
   - Test mapRow validates required fields
   - Test createMappingFromHeaders auto-detects columns

8. Create tests/unit/services/import/contact-importer.test.ts:
   - Test importContacts creates contacts
   - Test importContacts handles duplicates
   - Test importFromCsv processes file

9. Create src/services/import/index.ts:
   - Export all import components

Output all files with their complete contents.
```

---

## Phase 3: Trigger Detection

---

### Prompt 3.1: Text Processing Utilities

```text
Create text processing utilities for keyword matching and relevance scoring.

Current project has:
- Contact and Member domains
- Import functionality

Requirements:

1. Create src/services/matching/text-processor.ts:

   Export class TextProcessor:

   Methods:
   - tokenize(text: string): string[]
     - Convert to lowercase
     - Remove punctuation
     - Split on whitespace
     - Remove stop words
     - Return tokens

   - normalize(text: string): string
     - Lowercase
     - Remove extra whitespace
     - Remove special characters (keep alphanumeric)
     - Return normalized string

   - extractKeyPhrases(text: string, maxPhrases?: number): string[]
     - Extract meaningful phrases (2-3 word combinations)
     - Filter by relevance
     - Return top phrases

   - stemWord(word: string): string
     - Basic English stemming (remove common suffixes)
     - Return stemmed word

   Export const STOP_WORDS: Set<string>
   - Common English stop words (the, a, an, is, are, etc.)
   - About 100 words

2. Create src/services/matching/keyword-matcher.ts:

   Export class KeywordMatcher:

   constructor(options?: { useStemming?: boolean, caseSensitive?: boolean })

   Methods:
   - match(text: string, keywords: string[]): KeywordMatch[]
     - Find all keyword occurrences in text
     - Support multi-word keywords
     - Return matches with positions

   - matchAny(text: string, keywords: string[]): boolean
     - Return true if any keyword found

   - matchAll(text: string, keywords: string[]): boolean
     - Return true if all keywords found

   - countMatches(text: string, keywords: string[]): Map<string, number>
     - Count occurrences of each keyword
     - Return map of keyword to count

   - calculateRelevance(text: string, keywords: string[]): number
     - Calculate 0-1 relevance score
     - Factor in: match count, keyword coverage, position (earlier = better)

   interface KeywordMatch:
   - keyword: string
   - position: number
   - context: string (surrounding text)

3. Create src/services/matching/similarity.ts:

   Export functions for text similarity:

   - levenshteinDistance(a: string, b: string): number
     - Calculate edit distance between strings

   - jaccardSimilarity(a: string[], b: string[]): number
     - Calculate Jaccard index for token sets

   - cosineSimilarity(a: string, b: string): number
     - Calculate cosine similarity of token vectors

   - fuzzyMatch(query: string, candidates: string[]): Array<{ value: string, score: number }>
     - Find best matches from candidates
     - Use combination of algorithms
     - Return sorted by score

4. Create tests/unit/services/matching/text-processor.test.ts:
   - Test tokenize removes stop words
   - Test tokenize handles punctuation
   - Test normalize standardizes text
   - Test extractKeyPhrases finds meaningful phrases
   - Test stemWord handles common suffixes

5. Create tests/unit/services/matching/keyword-matcher.test.ts:
   - Test match finds single keywords
   - Test match finds multi-word keywords
   - Test matchAny returns true when found
   - Test matchAny returns false when not found
   - Test countMatches accurate counts
   - Test calculateRelevance scoring

6. Create tests/unit/services/matching/similarity.test.ts:
   - Test levenshteinDistance with exact match
   - Test levenshteinDistance with edits
   - Test jaccardSimilarity with overlap
   - Test cosineSimilarity accuracy
   - Test fuzzyMatch finds best matches

7. Create src/services/matching/index.ts:
   - Export all matching components

Output all files with their complete contents.
```

---

### Prompt 3.2: Event Detection Service

```text
Create a service to detect trigger events from contact data and activity.

Current project has:
- Contact and ContactEvent models
- Text processing and keyword matching
- Member trigger definitions

Requirements:

1. Create src/services/detection/event-detector.ts:

   Export class EventDetector:

   constructor(options: { contactRepository: ContactRepository })

   Methods:
   - detectJobChange(contact: Contact, newData: Partial<Contact>): JobChangeEvent | null
     - Compare current vs new job title/company
     - Detect promotion (same company, new title)
     - Detect company change
     - Return event or null

   - detectMilestone(contact: Contact, metadata: Record<string, unknown>): MilestoneEvent | null
     - Check for company funding news
     - Check for company growth signals
     - Check for anniversary dates
     - Return event or null

   - detectLifeEvent(contact: Contact): LifeEvent | null
     - Infer from age (turning 65, etc.)
     - Detect from metadata signals
     - Return event or null

   - detectKeywordTrigger(contact: Contact, keywords: string[]): KeywordTriggerEvent | null
     - Search contact data for keywords
     - Check job title, company, metadata
     - Return event with matched keywords

   - async detectAllEvents(contact: Contact, newData?: Partial<Contact>): Promise<DetectedEvent[]>
     - Run all detectors
     - Return array of detected events

   Types:

   interface DetectedEvent:
   - type: EventType
   - contactId: string
   - title: string
   - description: string
   - confidence: number (0-1)
   - detectedAt: number
   - metadata: Record<string, unknown>

   interface JobChangeEvent extends DetectedEvent:
   - previousTitle: string | null
   - newTitle: string | null
   - previousCompany: string | null
   - newCompany: string | null
   - isPromotion: boolean

   interface MilestoneEvent extends DetectedEvent:
   - milestoneType: 'funding' | 'growth' | 'anniversary' | 'award'
   - value?: string

   interface LifeEvent extends DetectedEvent:
   - lifeEventType: 'turning_65' | 'retirement' | 'marriage' | 'birth' | 'home_purchase'
   - inferredFrom: string

   interface KeywordTriggerEvent extends DetectedEvent:
   - matchedKeywords: string[]
   - matchContext: string

2. Create src/services/detection/event-processor.ts:

   Export class EventProcessor:

   constructor(options: { contactRepository: ContactRepository, eventDetector: EventDetector })

   Methods:
   - async processContactUpdate(contactId: string, newData: Partial<Contact>): Promise<ContactEvent[]>
     - Detect events from update
     - Create ContactEvent records
     - Return created events

   - async processNewContact(contact: Contact): Promise<ContactEvent[]>
     - Detect initial events for new contact
     - Store events
     - Return events

   - async scanContactsForEvents(options?: { since?: number, limit?: number }): Promise<Map<string, ContactEvent[]>>
     - Scan contacts for new events
     - Based on metadata changes, age, etc.
     - Return map of contactId to events

3. Create tests/unit/services/detection/event-detector.test.ts:
   - Test detectJobChange identifies company change
   - Test detectJobChange identifies promotion
   - Test detectJobChange returns null for no change
   - Test detectMilestone detects funding
   - Test detectLifeEvent detects turning 65
   - Test detectKeywordTrigger finds keywords
   - Test detectAllEvents combines results

4. Create tests/unit/services/detection/event-processor.test.ts:
   - Test processContactUpdate creates events
   - Test processNewContact creates initial events
   - Test scanContactsForEvents finds events

5. Create src/services/detection/index.ts:
   - Export all detection components

Output all files with their complete contents.
```

---

### Prompt 3.3: Trigger Rules Engine

```text
Create a rules engine to evaluate triggers and match contacts to members.

Current project has:
- Member trigger definitions
- Event detection service
- Keyword matching

Requirements:

1. Create src/services/rules/rule-types.ts:

   Export types for rule evaluation:

   interface TriggerRule:
   - id: string
   - memberId: string
   - type: TriggerType
   - conditions: RuleCondition[]
   - operator: 'AND' | 'OR' (how to combine conditions)
   - priority: number
   - isActive: boolean

   interface RuleCondition:
   - field: string (contact field to check)
   - operator: ConditionOperator
   - value: unknown
   - weight: number (for scoring)

   type ConditionOperator =
   | 'equals'
   | 'contains'
   | 'startsWith'
   | 'matches' (regex)
   | 'greaterThan'
   | 'lessThan'
   | 'inRange'
   | 'inList'
   | 'exists'

   interface RuleEvaluationResult:
   - ruleId: string
   - memberId: string
   - matched: boolean
   - score: number
   - matchedConditions: string[]
   - failedConditions: string[]

2. Create src/services/rules/condition-evaluator.ts:

   Export class ConditionEvaluator:

   Methods:
   - evaluate(condition: RuleCondition, context: EvaluationContext): ConditionResult
     - Evaluate single condition against context
     - Return result with match status and score

   - evaluateAll(conditions: RuleCondition[], context: EvaluationContext, operator: 'AND' | 'OR'): ConditionsResult
     - Evaluate all conditions
     - Combine with AND/OR logic
     - Return overall result

   interface EvaluationContext:
   - contact: Contact
   - event?: DetectedEvent
   - member: Member
   - referralCriteria?: ReferralCriteria

   interface ConditionResult:
   - condition: RuleCondition
   - matched: boolean
   - score: number
   - actualValue: unknown

   Private evaluator methods for each operator:
   - evaluateEquals(value: unknown, target: unknown): boolean
   - evaluateContains(value: string, target: string): boolean
   - evaluateMatches(value: string, pattern: string): boolean
   - evaluateInRange(value: number, range: [number, number]): boolean
   - etc.

3. Create src/services/rules/rule-engine.ts:

   Export class RuleEngine:

   constructor(options: { memberRepository: MemberRepository })

   Methods:
   - async loadRulesForMember(memberId: string): Promise<TriggerRule[]>
     - Load trigger definitions
     - Convert to TriggerRule format
     - Return rules

   - async loadAllRules(): Promise<Map<string, TriggerRule[]>>
     - Load rules for all members
     - Return map of memberId to rules

   - evaluateContactAgainstRule(contact: Contact, rule: TriggerRule, event?: DetectedEvent): RuleEvaluationResult
     - Evaluate single rule against contact
     - Return evaluation result

   - evaluateContactAgainstMember(contact: Contact, memberId: string, events?: DetectedEvent[]): MemberMatchResult
     - Evaluate all rules for member
     - Combine scores
     - Return match result

   - async findMatchingMembers(contact: Contact, events?: DetectedEvent[]): Promise<MemberMatchResult[]>
     - Evaluate contact against all members
     - Return sorted by match score
     - Filter to only matches above threshold

   interface MemberMatchResult:
   - memberId: string
   - memberName: string
   - overallScore: number
   - matchedRules: RuleEvaluationResult[]
   - suggestedLanguage: string

4. Create src/services/rules/rule-builder.ts:

   Export class RuleBuilder:
   - Helper class to construct rules from trigger definitions

   Methods:
   - static fromTriggerDefinition(trigger: TriggerDefinition, memberId: string): TriggerRule
   - static fromReferralCriteria(criteria: ReferralCriteria, memberId: string): TriggerRule[]

5. Create tests/unit/services/rules/condition-evaluator.test.ts:
   - Test evaluate 'equals' condition
   - Test evaluate 'contains' condition
   - Test evaluate 'matches' with regex
   - Test evaluate 'inRange' condition
   - Test evaluateAll with AND operator
   - Test evaluateAll with OR operator

6. Create tests/unit/services/rules/rule-engine.test.ts:
   - Test evaluateContactAgainstRule matches
   - Test evaluateContactAgainstRule scores correctly
   - Test evaluateContactAgainstMember combines rules
   - Test findMatchingMembers returns sorted results

7. Create src/services/rules/index.ts:
   - Export all rules components

Output all files with their complete contents.
```

---

## Phase 4: Alerts & Output

---

### Prompt 4.1: Referral Opportunity Model

```text
Create the referral opportunity model and repository for tracking matches.

Current project has:
- Member and Contact domains
- Event detection
- Rules engine

Requirements:

1. Create src/db/schema/opportunities.ts:

   referral_opportunities table:
   - id: text (primary key, UUID)
   - contactId: text (foreign key to contacts, not null)
   - memberId: text (foreign key to members, not null)
   - eventId: text (foreign key to contact_events, nullable)
   - matchScore: real (not null, 0-1)
   - matchedRules: text (JSON array of rule IDs)
   - suggestedLanguage: text
   - context: text (JSON object with match details)
   - status: text (not null: new, reviewed, referred, dismissed)
   - reviewedAt: integer
   - referredAt: integer
   - dismissedAt: integer
   - notes: text
   - createdAt: integer
   - updatedAt: integer

   Create indexes:
   - contactId
   - memberId
   - status
   - createdAt

2. Create src/domain/opportunity/types.ts:

   Export types:

   type OpportunityStatus = 'new' | 'reviewed' | 'referred' | 'dismissed'

   interface ReferralOpportunity:
   - id: string
   - contactId: string
   - memberId: string
   - eventId: string | null
   - matchScore: number
   - matchedRules: string[]
   - suggestedLanguage: string | null
   - context: OpportunityContext
   - status: OpportunityStatus
   - reviewedAt: number | null
   - referredAt: number | null
   - dismissedAt: number | null
   - notes: string | null
   - createdAt: number
   - updatedAt: number

   interface OpportunityContext:
   - triggerType: TriggerType
   - triggerDescription: string
   - matchedKeywords: string[]
   - contactSnapshot: Partial<Contact>
   - memberName: string
   - memberBusiness: string

   interface CreateOpportunityInput:
   - contactId: string
   - memberId: string
   - eventId?: string
   - matchScore: number
   - matchedRules: string[]
   - suggestedLanguage?: string
   - context: OpportunityContext

   interface OpportunityWithDetails extends ReferralOpportunity:
   - contact: Contact
   - member: Member

3. Create src/domain/opportunity/repository.ts:

   Export class OpportunityRepository:

   constructor(db: BetterSqlite3Database)

   Methods:
   - create(input: CreateOpportunityInput): Promise<ReferralOpportunity>

   - findById(id: string): Promise<ReferralOpportunity | null>

   - findByContactAndMember(contactId: string, memberId: string): Promise<ReferralOpportunity | null>
     - Check for existing opportunity (prevent duplicates)

   - findByStatus(status: OpportunityStatus, options?: { limit?: number }): Promise<ReferralOpportunity[]>

   - findRecent(options?: { since?: number, status?: OpportunityStatus, memberId?: string, limit?: number }): Promise<OpportunityWithDetails[]>
     - Get recent opportunities with contact/member details

   - updateStatus(id: string, status: OpportunityStatus, notes?: string): Promise<ReferralOpportunity>
     - Update status and set appropriate timestamp

   - markReviewed(id: string): Promise<ReferralOpportunity>

   - markReferred(id: string, notes?: string): Promise<ReferralOpportunity>

   - dismiss(id: string, reason?: string): Promise<ReferralOpportunity>

   - getStats(options?: { memberId?: string, since?: number }): Promise<OpportunityStats>

   interface OpportunityStats:
   - total: number
   - byStatus: Record<OpportunityStatus, number>
   - byMember: Map<string, number>
   - averageScore: number

4. Update src/db/schema/index.ts to export opportunity schema

5. Create tests/unit/domain/opportunity/repository.test.ts:
   - Test create() creates opportunity
   - Test findById() returns opportunity
   - Test findByContactAndMember() finds existing
   - Test findByStatus() filters correctly
   - Test findRecent() returns with details
   - Test updateStatus() updates correctly
   - Test markReferred() sets referredAt
   - Test dismiss() sets dismissedAt
   - Test getStats() calculates correctly

6. Create src/domain/opportunity/index.ts:
   - Export all opportunity components

Output all files with their complete contents.
```

---

### Prompt 4.2: Opportunity Matching Service

```text
Create the service that generates referral opportunities from detected events.

Current project has:
- ReferralOpportunity model and repository
- Event detection service
- Rules engine

Requirements:

1. Create src/services/opportunities/opportunity-generator.ts:

   Export class OpportunityGenerator:

   constructor(options: {
     opportunityRepository: OpportunityRepository
     memberRepository: MemberRepository
     contactRepository: ContactRepository
     ruleEngine: RuleEngine
   })

   Methods:
   - async generateFromEvent(event: ContactEvent): Promise<ReferralOpportunity[]>
     - Get contact for event
     - Find matching members using rule engine
     - Create opportunities for matches above threshold
     - Skip if opportunity already exists
     - Return created opportunities

   - async generateFromContact(contactId: string): Promise<ReferralOpportunity[]>
     - Load contact and recent events
     - Evaluate against all members
     - Create opportunities for best matches
     - Return created opportunities

   - async processNewContacts(since?: number): Promise<OpportunityBatchResult>
     - Find contacts created since timestamp
     - Generate opportunities for each
     - Return batch statistics

   - async processRecentEvents(since?: number): Promise<OpportunityBatchResult>
     - Find events detected since timestamp
     - Generate opportunities from events
     - Return batch statistics

   - async runFullScan(): Promise<OpportunityBatchResult>
     - Scan all contacts
     - Generate any missing opportunities
     - Return statistics

   interface OpportunityBatchResult:
   - contactsProcessed: number
   - eventsProcessed: number
   - opportunitiesCreated: number
   - duplicatesSkipped: number
   - errors: string[]
   - duration: number

   Private methods:
   - buildSuggestedLanguage(member: Member, contact: Contact, matchResult: MemberMatchResult): string
   - buildOpportunityContext(contact: Contact, member: Member, matchResult: MemberMatchResult, event?: ContactEvent): OpportunityContext
   - isDuplicateOpportunity(contactId: string, memberId: string): Promise<boolean>

2. Create src/services/opportunities/opportunity-scorer.ts:

   Export class OpportunityScorer:

   Methods:
   - calculateScore(matchResult: MemberMatchResult, contact: Contact, member: Member): number
     - Combine rule scores with other factors
     - Factor in: recency, contact completeness, keyword density
     - Return normalized 0-1 score

   - rankOpportunities(opportunities: ReferralOpportunity[]): ReferralOpportunity[]
     - Sort by score descending
     - Apply secondary sorting (recency, member priority)

   - filterByThreshold(opportunities: ReferralOpportunity[], threshold: number): ReferralOpportunity[]
     - Remove opportunities below threshold

   Export const DEFAULT_SCORE_THRESHOLD = 0.5

3. Create src/services/opportunities/index.ts:
   - Export all opportunity service components

4. Create tests/unit/services/opportunities/opportunity-generator.test.ts:
   - Test generateFromEvent creates opportunities
   - Test generateFromEvent skips duplicates
   - Test generateFromContact evaluates all members
   - Test processNewContacts batch processing

5. Create tests/unit/services/opportunities/opportunity-scorer.test.ts:
   - Test calculateScore returns 0-1
   - Test rankOpportunities sorts correctly
   - Test filterByThreshold removes low scores

6. Create tests/integration/services/opportunities/opportunity-generator.test.ts:
   - Test full flow: contact -> event -> opportunity
   - Test with seeded member data

Output all files with their complete contents.
```

---

### Prompt 4.3: Alert Generation

```text
Create the alert generation system for notifying about referral opportunities.

Current project has:
- Opportunity generation service
- Contact and Member data

Requirements:

1. Create src/services/alerts/alert-types.ts:

   Export types:

   interface Alert:
   - id: string
   - opportunityId: string
   - type: AlertType
   - priority: AlertPriority
   - title: string
   - summary: string
   - details: AlertDetails
   - createdAt: number
   - sentAt: number | null

   type AlertType = 'new_opportunity' | 'high_priority' | 'digest'
   type AlertPriority = 'high' | 'medium' | 'low'

   interface AlertDetails:
   - contactName: string
   - contactCompany: string | null
   - contactTitle: string | null
   - memberName: string
   - memberBusiness: string
   - triggerReason: string
   - matchScore: number
   - suggestedLanguage: string
   - contactUrl: string | null
   - linkedInUrl: string | null

   interface AlertDigest:
   - id: string
   - alerts: Alert[]
   - period: { start: number, end: number }
   - summary: DigestSummary
   - createdAt: number

   interface DigestSummary:
   - totalOpportunities: number
   - byMember: Array<{ memberName: string, count: number }>
   - highPriorityCount: number

2. Create src/services/alerts/alert-builder.ts:

   Export class AlertBuilder:

   Methods:
   - fromOpportunity(opportunity: OpportunityWithDetails): Alert
     - Build alert from opportunity
     - Determine priority from score
     - Format title and summary
     - Return alert

   - buildDigest(opportunities: OpportunityWithDetails[], period: { start: number, end: number }): AlertDigest
     - Group opportunities into digest
     - Calculate summary stats
     - Sort by priority
     - Return digest

   - formatAlertTitle(contact: Contact, member: Member): string
     - "Referral opportunity: [Contact] → [Member Business]"

   - formatAlertSummary(opportunity: OpportunityWithDetails): string
     - Brief description of why this is a match

   - determinePriority(score: number): AlertPriority
     - High: score >= 0.8
     - Medium: score >= 0.6
     - Low: score < 0.6

3. Create src/services/alerts/alert-templates.ts:

   Export templates for different alert formats:

   interface AlertTemplate:
   - render(alert: Alert): string

   Export class TextAlertTemplate implements AlertTemplate:
   - Plain text format for email/console

   Export class HtmlAlertTemplate implements AlertTemplate:
   - HTML format for email

   Export class MarkdownAlertTemplate implements AlertTemplate:
   - Markdown format for Slack/Discord

   Export class DigestHtmlTemplate:
   - render(digest: AlertDigest): string
   - HTML format for digest email

4. Create src/services/alerts/alert-service.ts:

   Export class AlertService:

   constructor(options: {
     opportunityRepository: OpportunityRepository
     alertBuilder: AlertBuilder
   })

   Methods:
   - async generateAlertsForNewOpportunities(since?: number): Promise<Alert[]>
     - Find new opportunities since timestamp
     - Build alerts for each
     - Return alerts (not sent yet)

   - async generateDailyDigest(): Promise<AlertDigest>
     - Get opportunities from last 24 hours
     - Build digest
     - Return digest

   - async generateWeeklyDigest(): Promise<AlertDigest>
     - Get opportunities from last 7 days
     - Build digest
     - Return digest

   - getPendingAlerts(): Promise<Alert[]>
     - Get alerts not yet sent

   - markAlertSent(alertId: string): Promise<void>
     - Update sentAt timestamp

5. Create tests/unit/services/alerts/alert-builder.test.ts:
   - Test fromOpportunity builds complete alert
   - Test determinePriority thresholds
   - Test formatAlertTitle format
   - Test buildDigest groups correctly

6. Create tests/unit/services/alerts/alert-templates.test.ts:
   - Test TextAlertTemplate renders correctly
   - Test HtmlAlertTemplate includes all fields
   - Test MarkdownAlertTemplate formatting

7. Create src/services/alerts/index.ts:
   - Export all alert components

Output all files with their complete contents.
```

---

### Prompt 4.4: Email Notification Delivery

```text
Create the email notification system for delivering alerts.

Current project has:
- Alert generation service
- Alert templates

Requirements:

1. Install dependencies:
   - @sendgrid/mail OR resend (pick one, I'll use Resend)
   - resend

2. Create src/config/email.ts:

   Export email configuration:
   - RESEND_API_KEY: string (from env)
   - EMAIL_FROM: string (from env, default: "noreply@example.com")
   - EMAIL_TO: string (from env, recipient email)
   - EMAIL_ENABLED: boolean (from env, default: false in test)

   Export function validateEmailConfig(): boolean
   - Check all required vars are set

3. Create src/services/notifications/email-sender.ts:

   Export class EmailSender:

   constructor(options?: { apiKey?: string, from?: string })

   Methods:
   - async send(email: EmailMessage): Promise<SendResult>
     - Send single email via Resend
     - Handle errors gracefully
     - Return result with messageId

   - async sendBatch(emails: EmailMessage[]): Promise<SendResult[]>
     - Send multiple emails
     - Return results

   interface EmailMessage:
   - to: string | string[]
   - subject: string
   - text?: string
   - html?: string

   interface SendResult:
   - success: boolean
   - messageId?: string
   - error?: string

   Export class MockEmailSender extends EmailSender:
   - For testing - stores sent emails in memory
   - getSentEmails(): EmailMessage[]
   - clearSentEmails(): void

4. Create src/services/notifications/notification-service.ts:

   Export class NotificationService:

   constructor(options: {
     alertService: AlertService
     emailSender: EmailSender
     templates: { html: HtmlAlertTemplate, text: TextAlertTemplate, digest: DigestHtmlTemplate }
     recipientEmail: string
   })

   Methods:
   - async sendAlert(alert: Alert): Promise<boolean>
     - Render alert with templates
     - Send email
     - Mark alert as sent
     - Return success status

   - async sendPendingAlerts(): Promise<NotificationResult>
     - Get pending alerts
     - Send each
     - Return statistics

   - async sendDailyDigest(): Promise<boolean>
     - Generate daily digest
     - Send digest email
     - Return success

   - async sendWeeklyDigest(): Promise<boolean>
     - Generate weekly digest
     - Send digest email
     - Return success

   interface NotificationResult:
   - sent: number
   - failed: number
   - errors: string[]

5. Create src/services/notifications/scheduler.ts:

   Export class NotificationScheduler:

   constructor(options: { notificationService: NotificationService })

   Methods:
   - startDailyDigest(cronExpression?: string): void
     - Default: "0 8 * * *" (8am daily)
     - Schedule daily digest

   - startWeeklyDigest(cronExpression?: string): void
     - Default: "0 8 * * 1" (8am Monday)
     - Schedule weekly digest

   - startRealtimeAlerts(intervalMs?: number): void
     - Default: 5 minutes
     - Check and send new alerts periodically

   - stop(): void
     - Stop all scheduled jobs

6. Update .env.example:
   - RESEND_API_KEY=
   - EMAIL_FROM=notifications@yourdomain.com
   - EMAIL_TO=your@email.com
   - EMAIL_ENABLED=false

7. Create tests/unit/services/notifications/email-sender.test.ts:
   - Test MockEmailSender stores emails
   - Test send() formats correctly
   - Test handles errors

8. Create tests/unit/services/notifications/notification-service.test.ts:
   - Use MockEmailSender
   - Test sendAlert sends and marks sent
   - Test sendPendingAlerts processes all
   - Test sendDailyDigest generates and sends

9. Create src/services/notifications/index.ts:
   - Export all notification components

Output all files with their complete contents.
```

---

## Phase 5: Tracking & Reporting

---

### Prompt 5.1: Referral Tracking Model

```text
Create the referral tracking model for recording actual referrals made.

Current project has:
- Opportunity model
- Member and Contact models

Requirements:

1. Create src/db/schema/tracking.ts:

   referral_tracking table:
   - id: text (primary key, UUID)
   - opportunityId: text (foreign key, nullable - referral might not come from system)
   - fromMemberId: text (not null - who gave the referral, usually "you")
   - toMemberId: text (not null - member receiving the referral)
   - contactId: text (foreign key to contacts, not null)
   - referredAt: integer (not null)
   - outcome: text (enum: pending, connected, meeting_scheduled, converted, declined, no_response)
   - outcomeAt: integer
   - outcomeNotes: text
   - followUpDate: integer
   - notes: text
   - createdAt: integer
   - updatedAt: integer

   Create indexes:
   - fromMemberId
   - toMemberId
   - contactId
   - outcome
   - referredAt

2. Create src/domain/tracking/types.ts:

   Export types:

   type ReferralOutcome = 'pending' | 'connected' | 'meeting_scheduled' | 'converted' | 'declined' | 'no_response'

   interface ReferralTracking:
   - id: string
   - opportunityId: string | null
   - fromMemberId: string
   - toMemberId: string
   - contactId: string
   - referredAt: number
   - outcome: ReferralOutcome
   - outcomeAt: number | null
   - outcomeNotes: string | null
   - followUpDate: number | null
   - notes: string | null
   - createdAt: number
   - updatedAt: number

   interface CreateReferralInput:
   - opportunityId?: string
   - toMemberId: string
   - contactId: string
   - notes?: string
   - followUpDate?: number

   interface ReferralWithDetails extends ReferralTracking:
   - contact: Contact
   - toMember: Member
   - fromMember: Member
   - opportunity?: ReferralOpportunity

3. Create src/domain/tracking/repository.ts:

   Export class TrackingRepository:

   constructor(db: BetterSqlite3Database)

   Methods:
   - create(input: CreateReferralInput, fromMemberId: string): Promise<ReferralTracking>
     - Set outcome to 'pending'
     - Set referredAt to now

   - findById(id: string): Promise<ReferralTracking | null>

   - findByContact(contactId: string): Promise<ReferralTracking[]>

   - findByMember(memberId: string, direction: 'from' | 'to'): Promise<ReferralTracking[]>

   - findPending(options?: { memberId?: string }): Promise<ReferralWithDetails[]>

   - findRequiringFollowUp(): Promise<ReferralWithDetails[]>
     - Follow up date <= today and outcome still pending

   - updateOutcome(id: string, outcome: ReferralOutcome, notes?: string): Promise<ReferralTracking>
     - Set outcome and outcomeAt

   - setFollowUpDate(id: string, date: number): Promise<ReferralTracking>

   - getStatsForMember(memberId: string, period?: { start: number, end: number }): Promise<MemberReferralStats>

   - getCrossReferralStats(period?: { start: number, end: number }): Promise<CrossReferralStats>

   interface MemberReferralStats:
   - memberId: string
   - given: number
   - received: number
   - byOutcome: Record<ReferralOutcome, number>
   - conversionRate: number

   interface CrossReferralStats:
   - totalReferrals: number
   - byMemberPair: Array<{ from: string, to: string, count: number }>
   - topGivers: Array<{ memberId: string, name: string, count: number }>
   - topReceivers: Array<{ memberId: string, name: string, count: number }>

4. Update src/db/schema/index.ts to export tracking schema

5. Create tests/unit/domain/tracking/repository.test.ts:
   - Test create() creates referral
   - Test findByMember returns correct direction
   - Test findPending filters correctly
   - Test findRequiringFollowUp finds overdue
   - Test updateOutcome updates correctly
   - Test getStatsForMember calculates correctly
   - Test getCrossReferralStats aggregates correctly

6. Create src/domain/tracking/index.ts:
   - Export all tracking components

Output all files with their complete contents.
```

---

### Prompt 5.2: Reporting Service

```text
Create the reporting service for referral analytics and quarterly metrics.

Current project has:
- Referral tracking model
- Opportunity model
- Member model

Requirements:

1. Create src/services/reporting/metrics-calculator.ts:

   Export class MetricsCalculator:

   constructor(options: {
     trackingRepository: TrackingRepository
     opportunityRepository: OpportunityRepository
     memberRepository: MemberRepository
   })

   Methods:
   - async getQuarterlyMetrics(quarter: Quarter): Promise<QuarterlyMetrics>
     - Calculate metrics for specified quarter

   - async getMemberEngagement(memberId: string, period: Period): Promise<MemberEngagement>
     - Get engagement stats for member

   - async getAllMemberEngagement(period: Period): Promise<MemberEngagement[]>
     - Get engagement for all members

   - async getCrossReferralMatrix(period: Period): Promise<CrossReferralMatrix>
     - Build matrix of member-to-member referrals

   - async getOpportunityFunnel(period: Period): Promise<OpportunityFunnel>
     - Track opportunities through stages

   interface Quarter:
   - year: number
   - quarter: 1 | 2 | 3 | 4

   interface Period:
   - start: number
   - end: number

   interface QuarterlyMetrics:
   - period: Period
   - opportunitiesGenerated: number
   - referralsMade: number
   - conversionRate: number
   - memberEngagement: MemberEngagement[]
   - topOpportunities: OpportunityWithDetails[]

   interface MemberEngagement:
   - memberId: string
   - memberName: string
   - opportunitiesReceived: number
   - referralsReceived: number
   - referralsGiven: number
   - lastInteractionAt: number | null
   - engagementScore: number

   interface CrossReferralMatrix:
   - members: Array<{ id: string, name: string }>
   - matrix: number[][] (row = from, col = to)

   interface OpportunityFunnel:
   - generated: number
   - reviewed: number
   - referred: number
   - converted: number
   - dismissed: number

2. Create src/services/reporting/report-generator.ts:

   Export class ReportGenerator:

   constructor(options: { metricsCalculator: MetricsCalculator })

   Methods:
   - async generateQuarterlyReport(quarter: Quarter): Promise<QuarterlyReport>
     - Build full quarterly report

   - async generateMemberReport(memberId: string, period: Period): Promise<MemberReport>
     - Build report for specific member

   - async generateEngagementSummary(period: Period): Promise<EngagementSummary>
     - Quick summary of engagement

   interface QuarterlyReport:
   - title: string
   - period: Period
   - metrics: QuarterlyMetrics
   - highlights: string[]
   - recommendations: string[]

   interface MemberReport:
   - memberId: string
   - memberName: string
   - period: Period
   - engagement: MemberEngagement
   - opportunities: OpportunityWithDetails[]
   - referrals: ReferralWithDetails[]

   interface EngagementSummary:
   - period: Period
   - totalMembers: number
   - activeMembers: number
   - averageEngagementScore: number
   - membersNeedingAttention: string[]

3. Create src/services/reporting/report-formatter.ts:

   Export class ReportFormatter:

   Methods:
   - formatQuarterlyReportMarkdown(report: QuarterlyReport): string
   - formatQuarterlyReportHtml(report: QuarterlyReport): string
   - formatMemberReportMarkdown(report: MemberReport): string
   - formatEngagementSummaryText(summary: EngagementSummary): string
   - formatCrossReferralMatrixAscii(matrix: CrossReferralMatrix): string

4. Create scripts/generate-report.ts:
   - CLI to generate reports
   - Arguments: report type, period, output format
   - npm script: "report:quarterly", "report:member"

5. Create tests/unit/services/reporting/metrics-calculator.test.ts:
   - Test getQuarterlyMetrics calculates correctly
   - Test getMemberEngagement returns stats
   - Test getCrossReferralMatrix builds matrix
   - Test getOpportunityFunnel counts stages

6. Create tests/unit/services/reporting/report-generator.test.ts:
   - Test generateQuarterlyReport includes all sections
   - Test generateMemberReport for specific member
   - Test generateEngagementSummary identifies inactive

7. Create src/services/reporting/index.ts:
   - Export all reporting components

Output all files with their complete contents.
```

---

### Prompt 5.3: CLI and API Endpoints

```text
Create CLI commands and API endpoints for interacting with the system.

Current project has:
- All domain models and services
- Reporting service

Requirements:

1. Install dependencies:
   - fastify
   - @fastify/cors
   - commander (for CLI)

2. Create src/cli/index.ts:

   Export CLI using Commander:

   Commands:
   - sync nexco <chapter-url>
     - Sync members from neXco chapter

   - import contacts <csv-file> [--mapping <mapping-file>]
     - Import contacts from CSV

   - scrape linkedin <profile-url>
     - Scrape single LinkedIn profile

   - scan [--since <date>]
     - Scan for new opportunities

   - alerts send [--digest]
     - Send pending alerts or digest

   - report quarterly [--quarter Q1|Q2|Q3|Q4] [--year YYYY]
     - Generate quarterly report

   - report member <member-name>
     - Generate member report

   - referral add <contact-name> <member-name>
     - Record a referral

   - referral update <referral-id> <outcome>
     - Update referral outcome

   - referral list [--pending]
     - List referrals

3. Create src/api/server.ts:

   Export function createServer(): FastifyInstance

   Configure:
   - CORS enabled
   - JSON body parser
   - Error handling

4. Create src/api/routes/members.ts:

   Routes:
   - GET /api/members - List all members
   - GET /api/members/:id - Get member details
   - GET /api/members/:id/opportunities - Get opportunities for member
   - GET /api/members/:id/referrals - Get referrals for member

5. Create src/api/routes/contacts.ts:

   Routes:
   - GET /api/contacts - Search contacts (query params)
   - GET /api/contacts/:id - Get contact details
   - POST /api/contacts - Create contact
   - PUT /api/contacts/:id - Update contact
   - GET /api/contacts/:id/events - Get contact events

6. Create src/api/routes/opportunities.ts:

   Routes:
   - GET /api/opportunities - List opportunities (filter by status, member)
   - GET /api/opportunities/:id - Get opportunity details
   - PUT /api/opportunities/:id/status - Update status
   - POST /api/opportunities/:id/refer - Convert to referral

7. Create src/api/routes/referrals.ts:

   Routes:
   - GET /api/referrals - List referrals
   - POST /api/referrals - Create referral
   - PUT /api/referrals/:id/outcome - Update outcome
   - GET /api/referrals/stats - Get statistics

8. Create src/api/routes/reports.ts:

   Routes:
   - GET /api/reports/quarterly - Get quarterly report
   - GET /api/reports/member/:id - Get member report
   - GET /api/reports/engagement - Get engagement summary

9. Create src/api/index.ts:
   - Export route registration
   - Export server factory

10. Update package.json scripts:
    - "start": "node dist/index.js"
    - "start:api": "node dist/api/server.js"
    - "cli": "node dist/cli/index.js"

11. Create src/index.ts (main entry):
    - Export all public APIs
    - Can be used as library

12. Create tests/integration/api/members.test.ts:
    - Test GET /api/members returns list
    - Test GET /api/members/:id returns member

13. Create tests/integration/cli/commands.test.ts:
    - Test CLI commands execute without error

Output all files with their complete contents.
```

---

## Phase 6: Wiring Everything Together

---

### Prompt 6.1: Application Bootstrap and Configuration

```text
Create the application bootstrap that wires all components together.

Current project has:
- All domain models
- All services
- CLI and API

Requirements:

1. Create src/container.ts:

   Dependency injection container:

   Export interface Container:
   - db: BetterSqlite3Database
   - repositories: {
       member: MemberRepository
       contact: ContactRepository
       opportunity: OpportunityRepository
       tracking: TrackingRepository
     }
   - services: {
       browserManager: BrowserManager
       rateLimiter: RateLimiter
       linkedInScraper: LinkedInProfileScraper
       nexcoScraper: NexcoChapterScraper
       eventDetector: EventDetector
       ruleEngine: RuleEngine
       opportunityGenerator: OpportunityGenerator
       alertService: AlertService
       notificationService: NotificationService
       metricsCalculator: MetricsCalculator
       reportGenerator: ReportGenerator
     }

   Export function createContainer(options?: ContainerOptions): Container
   - Initialize database
   - Create all repositories
   - Create all services with dependencies
   - Return container

   Export function destroyContainer(container: Container): Promise<void>
   - Close database
   - Close browser if open
   - Clean up resources

   interface ContainerOptions:
   - databaseUrl?: string
   - isTest?: boolean

2. Create src/app.ts:

   Export class Application:

   private container: Container

   Methods:
   - async initialize(): Promise<void>
     - Create container
     - Run migrations if needed
     - Verify database

   - async runSync(chapterUrl: string): Promise<SyncResult>
     - Run neXco sync

   - async runScan(): Promise<OpportunityBatchResult>
     - Scan for opportunities

   - async runAlerts(): Promise<NotificationResult>
     - Send pending alerts

   - async runDigest(type: 'daily' | 'weekly'): Promise<boolean>
     - Send digest

   - getContainer(): Container
     - Access container for advanced use

   - async shutdown(): Promise<void>
     - Clean up

3. Create src/main.ts:

   Main entry point:
   - Parse command line args
   - Initialize application
   - Run requested command
   - Handle errors
   - Shutdown cleanly

4. Update src/cli/index.ts:
   - Use Application class
   - Proper initialization/shutdown

5. Create src/api/server.ts updates:
   - Use Container for dependencies
   - Pass services to routes

6. Create scripts/dev.ts:
   - Development helper script
   - Easy access to all commands
   - REPL mode for testing

7. Create tests/integration/app.test.ts:
   - Test Application initializes
   - Test full sync flow
   - Test full opportunity flow
   - Test shutdown cleans up

8. Update package.json:
   - "dev": "npx tsx scripts/dev.ts"
   - "start": "node dist/main.js"

Output all files with their complete contents.
```

---

### Prompt 6.2: Job Scheduler and Background Tasks

```text
Create the job scheduler for automated background tasks.

Current project has:
- Application bootstrap
- All services

Requirements:

1. Install dependencies:
   - node-cron

2. Create src/jobs/job-types.ts:

   Export types:

   interface Job:
   - id: string
   - name: string
   - schedule: string (cron expression)
   - handler: () => Promise<JobResult>
   - enabled: boolean
   - lastRunAt: number | null
   - lastResult: JobResult | null

   interface JobResult:
   - success: boolean
   - message: string
   - data?: unknown
   - duration: number
   - error?: string

3. Create src/jobs/job-registry.ts:

   Export class JobRegistry:

   Methods:
   - register(job: Job): void
   - unregister(jobId: string): void
   - getJob(jobId: string): Job | undefined
   - getAllJobs(): Job[]
   - enableJob(jobId: string): void
   - disableJob(jobId: string): void

4. Create src/jobs/job-scheduler.ts:

   Export class JobScheduler:

   constructor(options: { registry: JobRegistry })

   Methods:
   - start(): void
     - Start all enabled jobs

   - stop(): void
     - Stop all jobs

   - runJobNow(jobId: string): Promise<JobResult>
     - Execute job immediately

   - getStatus(): SchedulerStatus

   interface SchedulerStatus:
   - isRunning: boolean
   - jobs: Array<{ id: string, name: string, enabled: boolean, nextRun: Date | null, lastRun: Date | null }>

5. Create src/jobs/definitions/index.ts:

   Define standard jobs:

   - nexcoSync: Sync neXco profiles (weekly)
   - opportunityScan: Scan for new opportunities (hourly)
   - dailyDigest: Send daily digest (daily 8am)
   - weeklyDigest: Send weekly digest (Monday 8am)
   - followUpCheck: Check for follow-ups needed (daily)

   Export function registerDefaultJobs(registry: JobRegistry, container: Container): void

6. Update src/app.ts:
   - Add job scheduler integration
   - Method: startScheduler(): void
   - Method: stopScheduler(): void

7. Create src/api/routes/jobs.ts:

   Routes:
   - GET /api/jobs - List all jobs
   - POST /api/jobs/:id/run - Run job now
   - PUT /api/jobs/:id/enable - Enable job
   - PUT /api/jobs/:id/disable - Disable job
   - GET /api/jobs/status - Get scheduler status

8. Create tests/unit/jobs/job-scheduler.test.ts:
   - Test start() schedules jobs
   - Test stop() clears schedules
   - Test runJobNow() executes immediately

9. Create src/jobs/index.ts:
   - Export all job components

Output all files with their complete contents.
```

---

### Prompt 6.3: Error Handling and Logging

```text
Create comprehensive error handling and logging for the application.

Current project has:
- Full application with all components
- Job scheduler

Requirements:

1. Install dependencies:
   - pino (logging)
   - pino-pretty (dev)

2. Create src/utils/logger.ts:

   Export logger configuration:

   - Create pino logger with:
     - Level from env (LOG_LEVEL, default: 'info')
     - Pretty print in development
     - JSON in production
     - Timestamp
     - Request ID support

   Export functions:
   - createLogger(name: string): Logger
   - createChildLogger(parent: Logger, context: object): Logger

   Export default logger instance

3. Create src/utils/errors.ts:

   Export custom error classes:

   class AppError extends Error:
   - code: string
   - statusCode: number
   - isOperational: boolean

   class ValidationError extends AppError
   class NotFoundError extends AppError
   class DatabaseError extends AppError
   class ScraperError extends AppError
   class RateLimitError extends AppError
   class ConfigurationError extends AppError

   Export function isOperationalError(error: unknown): boolean
   Export function formatError(error: unknown): object

4. Create src/utils/error-handler.ts:

   Export class ErrorHandler:

   Methods:
   - handle(error: unknown, context?: string): void
     - Log error appropriately
     - Determine if operational
     - Take action based on type

   - handleAsync<T>(fn: () => Promise<T>, context?: string): Promise<T>
     - Wrap async function with error handling

   - createErrorMiddleware(): FastifyErrorHandler
     - Fastify error handler middleware

5. Update all services to use logger:
   - Add logger to constructors
   - Log important operations
   - Log errors with context

6. Update src/api/server.ts:
   - Add request logging
   - Add error handler middleware
   - Log startup/shutdown

7. Update src/jobs/job-scheduler.ts:
   - Log job execution
   - Log job results
   - Log errors

8. Create src/utils/retry.ts:

   Export async function retry<T>(
     fn: () => Promise<T>,
     options?: RetryOptions
   ): Promise<T>

   interface RetryOptions:
   - maxAttempts: number (default: 3)
   - delayMs: number (default: 1000)
   - backoff: 'linear' | 'exponential' (default: exponential)
   - shouldRetry?: (error: unknown) => boolean

9. Create tests/unit/utils/error-handler.test.ts:
   - Test handle logs correctly
   - Test handleAsync catches errors
   - Test isOperationalError detection

10. Create tests/unit/utils/retry.test.ts:
    - Test retry succeeds on first try
    - Test retry retries on failure
    - Test retry respects maxAttempts
    - Test backoff timing

11. Update .env.example:
    - LOG_LEVEL=info

Output all files with their complete contents.
```

---

### Prompt 6.4: Integration Tests and Final Verification

```text
Create comprehensive integration tests and verify all components work together.

Current project has:
- Complete application
- All services wired together
- Error handling and logging

Requirements:

1. Create tests/integration/full-flow.test.ts:

   Test complete workflow:

   describe('Full Referral Flow'):
   - beforeAll: Initialize test database with seed data
   - afterAll: Clean up

   test('Complete referral workflow'):
   1. Create a test contact
   2. Add contact events
   3. Run opportunity scan
   4. Verify opportunity created
   5. Generate alert
   6. Mark as referred
   7. Update outcome
   8. Verify tracking recorded
   9. Generate report
   10. Verify report includes referral

2. Create tests/integration/scraper-flow.test.ts:

   Test scraper integration (marked slow, skippable):

   - Test neXco chapter scrape
   - Test sync service updates members
   - Test LinkedIn profile scrape (if not blocked)

3. Create tests/integration/api-flow.test.ts:

   Test API endpoints together:

   - Test member CRUD via API
   - Test contact CRUD via API
   - Test opportunity flow via API
   - Test referral recording via API
   - Test report generation via API

4. Create tests/integration/job-flow.test.ts:

   Test job execution:

   - Test opportunity scan job
   - Test alert sending job
   - Test jobs update status

5. Create scripts/verify-setup.ts:

   Verification script:
   - Check database connection
   - Check all tables exist
   - Check seed data present
   - Check configuration valid
   - Print status report

   npm script: "verify"

6. Create scripts/demo.ts:

   Demo script showing system capabilities:
   - Show current members
   - Create sample contact
   - Generate opportunity
   - Display alert
   - Record referral
   - Show report

   npm script: "demo"

7. Update README.md with:
   - Project overview
   - Setup instructions
   - Configuration
   - Usage examples
   - API documentation
   - CLI commands

8. Create docker-compose.yml (optional):
   - Service for running the app
   - Volume for database persistence

9. Final package.json updates:
   - Ensure all scripts work
   - Add "postinstall" for setup

10. Create .github/workflows/test.yml (optional):
    - Run tests on push
    - Run linting

Output all files with their complete contents.
```

---

## Summary

This prompt series implements the NOVA Core Referral Automation system in 24 incremental steps:

**Phase 1 (Prompts 1.1-1.8):** Project foundation, database, member/contact domains, seed data
**Phase 2 (Prompts 2.1-2.5):** Data ingestion from LinkedIn, neXco, CSV
**Phase 3 (Prompts 3.1-3.3):** Text processing, event detection, rules engine
**Phase 4 (Prompts 4.1-4.4):** Opportunities, alerts, email notifications
**Phase 5 (Prompts 5.1-5.3):** Tracking, reporting, CLI/API
**Phase 6 (Prompts 6.1-6.4):** Bootstrap, scheduler, error handling, integration tests

Each prompt:
- Is self-contained with full context
- Builds on previous work
- Includes test requirements
- Produces working, testable code
- Follows TDD principles
