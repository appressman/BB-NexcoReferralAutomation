# NOVA Core Referral Automation System - Blueprint

## Project Overview

A system to automate the identification of referral opportunities for members of the NOVA Core neXco chapter. The system monitors various data sources for trigger events that indicate someone in your network might need services from one of your chapter members.

---

## System Goals

1. **Monitor trigger events** across multiple data sources (LinkedIn, news, CRM, calendar)
2. **Match triggers to members** based on defined referral criteria
3. **Generate actionable alerts** with context and suggested referral language
4. **Track referral activity** to ensure quarterly engagement goals
5. **Provide reporting** on referral patterns and opportunities

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                        Data Sources Layer                           │
├──────────┬──────────┬──────────┬──────────┬──────────┬─────────────┤
│ LinkedIn │  News    │  CRM     │ Calendar │  Manual  │  neXco      │
│ Profiles │  Feeds   │  Contacts│  Events  │  Input   │  Profiles   │
└────┬─────┴────┬─────┴────┬─────┴────┬─────┴────┬─────┴──────┬──────┘
     │          │          │          │          │            │
     └──────────┴──────────┴────┬─────┴──────────┴────────────┘
                                │
                    ┌───────────▼───────────┐
                    │   Ingestion Service   │
                    │  (Normalize & Store)  │
                    └───────────┬───────────┘
                                │
                    ┌───────────▼───────────┐
                    │   Contact Database    │
                    │  (SQLite/PostgreSQL)  │
                    └───────────┬───────────┘
                                │
                    ┌───────────▼───────────┐
                    │   Trigger Detection   │
                    │      Engine           │
                    └───────────┬───────────┘
                                │
                    ┌───────────▼───────────┐
                    │   Member Matching     │
                    │      Service          │
                    └───────────┬───────────┘
                                │
                    ┌───────────▼───────────┐
                    │   Alert Generation    │
                    │      Service          │
                    └───────────┬───────────┘
                                │
          ┌─────────────────────┼─────────────────────┐
          │                     │                     │
   ┌──────▼──────┐      ┌───────▼───────┐     ┌──────▼──────┐
   │   Email     │      │   Dashboard   │     │   Slack/    │
   │   Alerts    │      │   (Web UI)    │     │   Webhook   │
   └─────────────┘      └───────────────┘     └─────────────┘
```

---

## Core Components

### 1. Member Profile Store
- Store NOVA Core member data with referral criteria
- Keywords, triggers, ideal client profiles per member
- LinkedIn URLs and contact information

### 2. Contact Database
- Central store for all contacts from various sources
- Tracks: name, company, role, life events, last interaction
- Links to source records (LinkedIn ID, CRM ID, etc.)

### 3. Data Connectors
- **LinkedIn Scraper**: Public profile data via Puppeteer (handles login dismissal)
- **News Monitor**: RSS feeds + news APIs for local business news
- **CRM Connector**: Import contacts from existing CRM
- **Calendar Connector**: Google Calendar integration for tracking meetings
- **neXco Scraper**: Pull member profiles from neXco website

### 4. Trigger Detection Engine
- Rules-based matching against trigger criteria
- Keyword detection in job titles, posts, news mentions
- Life event inference (age-based, job change, etc.)
- Configurable trigger definitions per member

### 5. Alert System
- Generate alerts when triggers match member criteria
- Include: contact info, trigger context, suggested language
- Support email digest, webhook, and dashboard views

### 6. Tracking & Reporting
- Track referrals made vs. opportunities identified
- Quarterly engagement tracking per member
- Cross-referral analysis

---

## Technology Stack

| Component | Technology | Rationale |
|-----------|------------|-----------|
| Runtime | Node.js 20+ / TypeScript | Type safety, async support |
| Database | SQLite (dev) / PostgreSQL (prod) | Simple to start, scales well |
| ORM | Drizzle ORM | Type-safe, lightweight |
| Web Scraping | Puppeteer | Handles JS-heavy sites, login prompts |
| Job Scheduling | node-cron / BullMQ | Reliable scheduled tasks |
| API Framework | Fastify | Fast, TypeScript-friendly |
| Testing | Vitest | Fast, modern test runner |
| Web UI | React + Vite (optional) | Simple dashboard |

---

## Data Models

### Member
```typescript
interface Member {
  id: string;
  name: string;
  businessName: string;
  profession: string;
  linkedInUrl?: string;
  website?: string;
  email?: string;
  phone?: string;
  referralCriteria: ReferralCriteria;
  createdAt: Date;
  updatedAt: Date;
}

interface ReferralCriteria {
  keywords: string[];
  businessSizeMin?: number;
  businessSizeMax?: number;
  employeeCountMin?: number;
  employeeCountMax?: number;
  targetDemographics?: string[];
  triggerEvents: TriggerEvent[];
  referralLanguage: string;
}

interface TriggerEvent {
  type: 'job_change' | 'company_milestone' | 'life_event' | 'keyword_match' | 'age_based';
  description: string;
  keywords?: string[];
  ageRange?: { min?: number; max?: number };
}
```

### Contact
```typescript
interface Contact {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  company?: string;
  jobTitle?: string;
  linkedInId?: string;
  linkedInUrl?: string;
  estimatedAge?: number;
  location?: string;
  source: 'linkedin' | 'crm' | 'manual' | 'news';
  sourceId?: string;
  metadata: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}
```

### ContactEvent
```typescript
interface ContactEvent {
  id: string;
  contactId: string;
  eventType: 'job_change' | 'promotion' | 'company_news' | 'birthday' | 'anniversary' | 'post' | 'custom';
  eventDate: Date;
  description: string;
  rawData?: Record<string, unknown>;
  detectedAt: Date;
}
```

### ReferralOpportunity
```typescript
interface ReferralOpportunity {
  id: string;
  contactId: string;
  memberId: string;
  triggerEventId: string;
  matchScore: number;
  suggestedLanguage: string;
  status: 'new' | 'reviewed' | 'referred' | 'dismissed';
  createdAt: Date;
  updatedAt: Date;
}
```

### ReferralTracking
```typescript
interface ReferralTracking {
  id: string;
  fromMemberId: string; // You
  toMemberId: string;   // Chapter member
  contactId: string;
  opportunityId?: string;
  referredAt: Date;
  outcome?: 'pending' | 'connected' | 'converted' | 'declined';
  notes?: string;
}
```

---

## Key Features by Phase

### Phase 1: Foundation
- Project setup with TypeScript, testing
- Database schema and migrations
- Member profile CRUD
- Contact CRUD
- Seed data from specification

### Phase 2: Data Ingestion
- LinkedIn public profile scraper
- neXco profile scraper
- Manual contact import (CSV)
- Contact deduplication

### Phase 3: Trigger Detection
- Keyword matching engine
- Job change detection
- Life event inference
- Configurable trigger rules

### Phase 4: Alert System
- Referral opportunity matching
- Alert generation with context
- Email digest delivery
- Basic dashboard view

### Phase 5: Tracking & Reporting
- Referral tracking
- Quarterly engagement metrics
- Member-to-member flow analysis

### Phase 6: Enhancements
- News feed monitoring
- Calendar integration
- Slack/webhook notifications
- AI-powered trigger detection

---

## Security Considerations

- Store API keys in environment variables
- Rate limit all scrapers to avoid blocks
- No credential storage for LinkedIn (public profiles only)
- Encrypt sensitive contact data at rest
- GDPR-compliant data handling

---

## Success Metrics

1. **Coverage**: % of chapter members with active trigger monitoring
2. **Opportunity Rate**: Referral opportunities identified per week
3. **Conversion Rate**: Opportunities acted upon / total opportunities
4. **Engagement**: Quarterly conversations tracked per member
5. **Balance**: Referrals given vs. received per member
