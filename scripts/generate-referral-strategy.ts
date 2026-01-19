#!/usr/bin/env tsx
/**
 * Generate Referral Strategy Report for a neXco Chapter
 *
 * Usage: npx tsx scripts/generate-referral-strategy.ts <chapter-url> [output-file]
 * Example: npx tsx scripts/generate-referral-strategy.ts https://members.nexconational.com/loudoun-b2b/
 */

import { chromium } from 'playwright';
import { writeFileSync } from 'fs';
import { resolve } from 'path';

interface MemberProfile {
  name: string;
  business: string;
  role: string;
  linkedin: string | null;
  bio: string | null;
  services: string[];
  email: string | null;
  phone: string | null;
  website: string | null;
}

async function scrapeChapterMembers(chapterUrl: string): Promise<MemberProfile[]> {
  console.log(`Scraping ${chapterUrl}...`);

  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  try {
    await page.goto(chapterUrl, { waitUntil: 'networkidle', timeout: 60000 });
    await page.waitForTimeout(2000);

    // Wait for the user directory to load
    await page.waitForSelector('.accessally-user-directory-user-entry', { timeout: 10000 });
    await page.waitForTimeout(2000); // Wait for dynamic content to load

    // Extract members from the page
    const members = await page.$$eval('.accessally-user-directory-user-entry', function(elements) {
      return elements.map(function(el) {
        var descItems = el.querySelectorAll('.accessally-user-directory-description-item');
        var name = (descItems[0] && descItems[0].textContent) ? descItems[0].textContent.trim() : '';
        var business = (descItems[1] && descItems[1].textContent) ? descItems[1].textContent.trim() : '';
        var role = (descItems[2] && descItems[2].textContent) ? descItems[2].textContent.trim() : '';

        var linkedinLink = el.querySelector('a[href*="linkedin.com"]');
        var linkedin = linkedinLink ? linkedinLink.href : null;

        var mailtoLink = el.querySelector('a[href^="mailto:"]');
        var email = mailtoLink ? mailtoLink.href.replace('mailto:', '') : null;

        var telLink = el.querySelector('a[href^="tel:"]');
        var phone = telLink ? telLink.href.replace('tel:', '') : null;

        var website = null;
        var httpLinks = el.querySelectorAll('a[href*="http"]');
        for (var i = 0; i < httpLinks.length; i++) {
          var href = httpLinks[i].href;
          if (href.indexOf('linkedin.com') === -1 && href.indexOf('mailto:') === -1 && href.indexOf('tel:') === -1) {
            website = href;
            break;
          }
        }

        var bio = null;
        var bioEl = el.querySelector('.accessally-user-directory-user-profile-description');
        if (bioEl && bioEl.textContent) {
          bio = bioEl.textContent.trim();
        } else if (descItems.length > 3) {
          var bioTexts = [];
          for (var j = 3; j < descItems.length; j++) {
            if (descItems[j].textContent) {
              var text = descItems[j].textContent.trim();
              if (text) bioTexts.push(text);
            }
          }
          bio = bioTexts.join(' ') || null;
        }

        return {
          name: name,
          business: business,
          role: role,
          linkedin: linkedin,
          bio: bio,
          services: [],
          email: email,
          phone: phone,
          website: website
        };
      }).filter(function(m) { return m.name; });
    });

    await browser.close();
    console.log(`Found ${members.length} members`);
    return members;

  } catch (error) {
    await browser.close();
    throw new Error(`Failed to scrape chapter: ${error instanceof Error ? error.message : String(error)}`);
  }
}

function generateReport(members: MemberProfile[], chapterUrl: string): string {
  const chapterName = chapterUrl.split('/').filter(Boolean).pop() || 'Chapter';
  const date = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

  let report = `# ${chapterName.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')} Referral Network Strategy\n\n`;
  report += `**Generated:** ${date}\n`;
  report += `**Purpose:** Quarterly engagement plan and referral identification criteria for each member\n\n`;
  report += `---\n\n`;

  report += `## Executive Summary\n\n`;
  report += `Your ${chapterName} chapter has ${members.length} members spanning various industries. `;
  report += `This document provides a referral strategy for connecting members with potential clients and partners.\n\n`;
  report += `---\n\n`;

  report += `## Member Referral Profiles\n\n`;

  members.forEach((member, index) => {
    report += `### ${index + 1}. ${member.name}\n\n`;

    if (member.business) report += `**Business:** ${member.business}\n`;
    if (member.role) report += `**Role:** ${member.role}\n`;
    if (member.linkedin) report += `**LinkedIn:** ${member.linkedin.split('/').pop()}\n`;
    if (member.email) report += `**Email:** ${member.email}\n`;
    if (member.phone) report += `**Phone:** ${member.phone}\n`;
    if (member.website) report += `**Website:** ${member.website}\n`;

    report += `\n#### What They Do\n\n`;
    report += member.bio || `${member.role || 'Professional'} at ${member.business || 'their company'}.\n`;

    report += `\n#### Ideal Referral Profile\n\n`;
    report += `*[To be completed: Describe ideal client/customer profile based on their business]*\n`;

    report += `\n#### Trigger Events to Monitor\n\n`;
    report += `*[To be completed: List specific events that indicate someone needs their services]*\n`;
    report += `- Example: [Industry-specific event]\n`;
    report += `- Example: [Life event relevant to their service]\n`;
    report += `- Example: [Business milestone that creates opportunity]\n`;

    report += `\n#### Referral Language\n\n`;
    report += `*"[To be completed: Suggested language for making warm introductions to this member]"*\n\n`;

    report += `---\n\n`;
  });

  report += `## Automation Criteria Summary\n\n`;
  report += `For your automation system, here are suggested monitoring criteria per member:\n\n`;
  report += `\`\`\`yaml\n`;

  members.forEach((member) => {
    const memberKey = member.name.toUpperCase().replace(/\s+/g, '_').replace(/[^A-Z_]/g, '');
    report += `${memberKey}:\n`;
    report += `  business: "${member.business || 'N/A'}"\n`;
    report += `  keywords: ["[keyword1]", "[keyword2]", "[keyword3]"]\n`;
    report += `  triggers: ["[trigger1]", "[trigger2]"]\n`;
    if (member.linkedin) {
      report += `  linkedin: "${member.linkedin}"\n`;
    }
    report += `\n`;
  });

  report += `\`\`\`\n\n`;
  report += `---\n\n`;
  report += `*Report generated by neXco Referral Automation Tool*\n`;
  report += `*This is a starter template - customize trigger events and referral criteria based on conversations with each member*\n`;

  return report;
}

async function main() {
  const args = process.argv.slice(2);

  if (args.length === 0) {
    console.error('Usage: npx tsx scripts/generate-referral-strategy.ts <chapter-url> [output-file]');
    console.error('Example: npx tsx scripts/generate-referral-strategy.ts https://members.nexconational.com/loudoun-b2b/');
    process.exit(1);
  }

  const chapterUrl = args[0];
  const outputFile = args[1] || resolve(process.cwd(), 'referral-strategy.md');

  console.log('neXco Referral Strategy Generator');
  console.log('================================\n');

  try {
    const members = await scrapeChapterMembers(chapterUrl);

    if (members.length === 0) {
      console.error('No members found. The page structure may have changed.');
      process.exit(1);
    }

    const report = generateReport(members, chapterUrl);

    writeFileSync(outputFile, report, 'utf-8');
    console.log(`\n✅ Report generated: ${outputFile}`);
    console.log(`\nFound ${members.length} members:`);
    members.forEach((m, i) => {
      console.log(`  ${i + 1}. ${m.name} - ${m.business || 'N/A'}`);
    });

  } catch (error) {
    console.error('Error:', error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}

main();
