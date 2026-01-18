# NOVA Core Referral Automation

An automated system for identifying and tracking referral opportunities within your neXco NOVA Core chapter network.

## Overview

This system monitors your network for trigger events that indicate when someone might need services from one of your chapter members. It automates the identification of referral opportunities, generates alerts, and tracks your referral activity to help you maintain quarterly engagement goals.

## Features

- **Member Profile Management**: Store and manage NOVA Core member profiles with detailed referral criteria
- **Multi-Source Data Ingestion**: Import contacts from LinkedIn, neXco profiles, and CSV files
- **Trigger Detection**: Automatically detect job changes, life events, and keyword matches
- **Opportunity Matching**: Match contacts to members based on configurable rules
- **Alert System**: Receive email notifications and digests about new opportunities
- **Referral Tracking**: Record referrals and track outcomes
- **Reporting**: Generate quarterly engagement reports and cross-referral analytics

## Documentation

- [BLUEPRINT.md](./BLUEPRINT.md) - System architecture and design
- [IMPLEMENTATION_CHUNKS.md](./IMPLEMENTATION_CHUNKS.md) - Development phases and chunks
- [PROMPTS.md](./PROMPTS.md) - TDD implementation prompts
- [TODO.md](./TODO.md) - Implementation checklist

## Getting Started

### Prerequisites

- Node.js 20+
- npm or yarn

### Installation

```bash
# Install dependencies
npm install

# Set up environment
cp .env.example .env
# Edit .env with your configuration

# Initialize database
npm run db:migrate

# Seed member data
npm run db:seed
```

### Usage

```bash
# Sync members from neXco
npm run cli sync nexco <chapter-url>

# Import contacts from CSV
npm run cli import contacts <file.csv>

# Scan for opportunities
npm run cli scan

# Send alerts
npm run cli alerts send

# Generate quarterly report
npm run cli report quarterly

# Start API server
npm run start:api

# Start with job scheduler
npm run start
```

## Project Structure

```
src/
├── api/           # REST API endpoints
├── cli/           # Command-line interface
├── config/        # Configuration management
├── db/            # Database schemas and connections
├── domain/        # Domain models (member, contact, opportunity, tracking)
├── jobs/          # Scheduled background jobs
├── services/      # Business logic services
│   ├── alerts/
│   ├── detection/
│   ├── import/
│   ├── matching/
│   ├── notifications/
│   ├── opportunities/
│   ├── reporting/
│   ├── rules/
│   └── scraper/
└── utils/         # Utility functions
```

## Configuration

Key environment variables:

| Variable | Description | Default |
|----------|-------------|---------|
| `DATABASE_URL` | SQLite database path | `./data/referrals.db` |
| `NODE_ENV` | Environment | `development` |
| `LOG_LEVEL` | Logging level | `info` |
| `RESEND_API_KEY` | Resend API key for email | - |
| `EMAIL_FROM` | Sender email address | - |
| `EMAIL_TO` | Recipient email address | - |
| `EMAIL_ENABLED` | Enable email sending | `false` |

## Development

```bash
# Run tests
npm test

# Run tests in watch mode
npm run test:watch

# Lint code
npm run lint

# Format code
npm run format

# Development mode
npm run dev
```

## License

Private - All rights reserved

---

*Built for the NOVA Core neXco chapter*
