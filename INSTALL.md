# neXco Referral Strategy Generator - Installation Guide

This tool generates referral strategy reports for your neXco chapter by scraping your chapter's member directory and creating a structured document with referral opportunities.

## What This Tool Does

- Scrapes your chapter's member directory from nexconational.com
- Extracts member profiles (name, business, role, LinkedIn, contact info)
- Generates a structured Markdown report with:
  - Executive summary
  - Individual member profiles
  - Ideal referral profiles (template to fill in)
  - Trigger events to monitor
  - Referral language suggestions
  - Automation criteria for future use

## Requirements

- **Node.js 20 or higher** - [Download here](https://nodejs.org/)
- **Git** (optional, for cloning) - [Download here](https://git-scm.com/)
- **Internet connection**
- **Your chapter's neXco URL** (e.g., https://members.nexconational.com/your-chapter/)

## Installation

### Option 1: Download ZIP (Easiest)

1. Download this project as a ZIP file
2. Extract the ZIP to a folder on your computer
3. Open Terminal (Mac/Linux) or Command Prompt (Windows)
4. Navigate to the folder:
   ```bash
   cd path/to/BB-NexcoReferralAutomation
   ```

### Option 2: Clone with Git

```bash
git clone https://github.com/appressman/BB-NexcoReferralAutomation.git
cd BB-NexcoReferralAutomation
```

## Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Install Playwright browser:**
   ```bash
   npx playwright install chromium
   ```

   **Note:** On Linux, you may also need to install system dependencies:
   ```bash
   npx playwright install-deps chromium
   ```

That's it! You're ready to generate reports.

## Usage

### Generate a Referral Strategy Report

```bash
npx tsx scripts/generate-referral-strategy.ts <your-chapter-url> [output-file.md]
```

**Example:**
```bash
npx tsx scripts/generate-referral-strategy.ts https://members.nexconational.com/loudoun-b2b/ my-chapter-report.md
```

If you don't specify an output file, it defaults to `referral-strategy.md` in the current directory.

### What You'll Get

The script will:
1. Open your chapter's member directory page
2. Extract all member profiles
3. Generate a Markdown report (`.md` file)
4. Display a list of found members in the terminal

**Output example:**
```
neXco Referral Strategy Generator
================================

Scraping https://members.nexconational.com/loudoun-b2b/...
Found 9 members

✅ Report generated: my-chapter-report.md

Found 9 members:
  1. John Smith - ABC Company
  2. Jane Doe - XYZ Corp
  ...
```

## Viewing the Report

The generated report is a Markdown (`.md`) file. You can open it with:

- **Any text editor** (Notepad, TextEdit, VS Code, etc.)
- **Markdown viewers** (Typora, Mark Text, etc.)
- **Upload to Google Docs** (File → Open → Upload)

## Customizing the Report

The generated report includes template sections that need to be filled in based on your conversations with each member:

### For Each Member, Complete:

1. **Ideal Referral Profile**
   - Who is their ideal client/customer?
   - What business size/revenue range?
   - What industries do they serve?

2. **Trigger Events to Monitor**
   - What life events indicate someone needs their services?
   - What business milestones create opportunities?
   - What announcements should you watch for?

3. **Referral Language**
   - How should you introduce this member?
   - What's their unique value proposition?
   - What makes them different from competitors?

### Example (from NOVA Core report):

```markdown
#### Ideal Referral Profile
- Business owners with $1-15M revenue
- Professionals approaching retirement (55+)
- Recently received liquidity event

#### Trigger Events to Monitor
- Business owners discussing exit planning
- Companies hitting growth milestones
- Recent liquidity events (business sale, large contracts)

#### Referral Language
"I know a financial advisor who specializes in working with established
business owners like you. He focuses on the $1-15M revenue range and
understands the complexity of business owner wealth planning."
```

## Troubleshooting

### Error: "No members found"

**Cause:** The page structure may be different or the page requires authentication.

**Solutions:**
1. Verify your chapter URL is correct
2. Check if the page is publicly accessible (open in a browser first)
3. Make sure you're using the main chapter directory page (not a profile page)

### Error: "Cannot find module"

**Cause:** Dependencies not installed.

**Solution:**
```bash
npm install
```

### Error: "browserType.launch: ... shared libraries"

**Cause:** Missing system dependencies (Linux only).

**Solution:**
```bash
npx playwright install-deps chromium
```

### Script hangs or times out

**Cause:** Slow network or page not loading.

**Solutions:**
1. Check your internet connection
2. Try again (sometimes pages are slow to load)
3. The script has a 60-second timeout - it will fail if the page doesn't load

## Advanced Usage

### Run on Multiple Chapters

Create a simple script to generate reports for multiple chapters:

```bash
#!/bin/bash
# generate-all-chapters.sh

npx tsx scripts/generate-referral-strategy.ts https://members.nexconational.com/nova-core/ nova-core-strategy.md
npx tsx scripts/generate-referral-strategy.ts https://members.nexconational.com/loudoun-b2b/ loudoun-b2b-strategy.md
npx tsx scripts/generate-referral-strategy.ts https://members.nexconational.com/your-chapter/ your-chapter-strategy.md
```

Run with:
```bash
chmod +x generate-all-chapters.sh
./generate-all-chapters.sh
```

### Schedule Automated Updates

You can schedule the script to run weekly/monthly using:

- **Windows:** Task Scheduler
- **Mac:** Automator or cron
- **Linux:** crontab

## Support

For issues or questions:
1. Check the troubleshooting section above
2. Verify all requirements are met
3. Make sure your chapter URL is publicly accessible

## System Requirements

- **RAM:** 2GB minimum, 4GB recommended
- **Disk Space:** ~500MB for dependencies
- **OS:** Windows 10+, macOS 10.14+, Ubuntu 20.04+
- **Network:** Broadband internet connection

## Security & Privacy

- This tool only scrapes publicly available member directory information
- No authentication credentials are stored
- No data is sent to external servers (runs entirely on your machine)
- All data stays on your local computer

## License

Copyright © 2026 Business Builders. All rights reserved.

This tool is provided for use by neXco chapter leaders only.

---

**Need help?** Contact Adam Pressman at adam@leadershipshape.com
