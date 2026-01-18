/**
 * Job change detection service
 * Detects job changes by comparing LinkedIn profile snapshots
 */

import type {
  ProfileSnapshot,
  JobChangeResult,
  JobChangeType,
  JobChangeDetectionOptions,
} from './types.js';

const DEFAULT_OPTIONS: JobChangeDetectionOptions = {
  minDaysBetweenChanges: 7,
  detectTitleChanges: true,
  minConfidence: 0.5,
};

// Seniority levels for promotion detection
const SENIORITY_LEVELS: Record<string, number> = {
  intern: 0,
  trainee: 0,
  junior: 1,
  associate: 2,
  mid: 3,
  senior: 4,
  staff: 5,
  principal: 6,
  lead: 5,
  manager: 6,
  director: 7,
  vp: 8,
  chief: 9,
  cto: 9,
  ceo: 10,
  president: 10,
  founder: 10,
};

// Level patterns (Engineer I, Engineer II, Level 3, etc.)
const LEVEL_PATTERN = /(?:level\s*)?(\d+)|(?:i{1,3}|iv|v)$/i;

/**
 * Detects job changes from profile snapshots
 */
export class JobChangeDetector {
  private options: JobChangeDetectionOptions;

  constructor(options: Partial<JobChangeDetectionOptions> = {}) {
    this.options = { ...DEFAULT_OPTIONS, ...options };
  }

  /**
   * Detect change between two profile snapshots
   */
  detectChange(previous: ProfileSnapshot, current: ProfileSnapshot): JobChangeResult {
    const normalizedPrevCompany = this.normalizeCompanyName(previous.company);
    const normalizedCurrCompany = this.normalizeCompanyName(current.company);
    const companyChanged = normalizedPrevCompany !== normalizedCurrCompany;

    const normalizedPrevTitle = this.normalizeTitle(previous.jobTitle);
    const normalizedCurrTitle = this.normalizeTitle(current.jobTitle);
    const titleChanged = normalizedPrevTitle !== normalizedCurrTitle;

    // Determine change type and confidence
    let changeType: JobChangeType | null = null;
    let confidence = 0;

    // Special case: leaving job (company/title becoming null)
    const isLeavingJob = previous.company && !current.company;

    if (isLeavingJob) {
      // Leaving a job is a company change, not new job
      changeType = 'company_change';
      confidence = this.calculateCompanyChangeConfidence(previous, current);
    } else if (companyChanged && titleChanged) {
      // Both company and title changed - new job
      changeType = 'new_job';
      confidence = this.calculateNewJobConfidence(previous, current);
    } else if (companyChanged) {
      // Only company changed
      changeType = 'company_change';
      confidence = this.calculateCompanyChangeConfidence(previous, current);
    } else if (titleChanged) {
      // Only title changed - could be promotion
      if (this.isPromotion(previous.jobTitle, current.jobTitle)) {
        changeType = 'promotion';
        confidence = this.calculatePromotionConfidence(previous.jobTitle, current.jobTitle);
      } else {
        changeType = 'title_change';
        confidence = 0.6;
      }
    }

    // Check for industry change as well
    if (!changeType && previous.industry && current.industry) {
      if (previous.industry.toLowerCase() !== current.industry.toLowerCase()) {
        changeType = 'industry_change';
        confidence = 0.7;
      }
    }

    const hasChange = changeType !== null;

    return {
      hasChange,
      changeType,
      previousCompany: previous.company,
      currentCompany: current.company,
      previousTitle: previous.jobTitle,
      currentTitle: current.jobTitle,
      detectedAt: new Date(),
      confidence,
    };
  }

  /**
   * Detect changes for multiple snapshot pairs
   */
  detectChanges(
    pairs: Array<{ previous: ProfileSnapshot; current: ProfileSnapshot }>,
    options?: Partial<JobChangeDetectionOptions>
  ): JobChangeResult[] {
    const opts = { ...this.options, ...options };

    return pairs.map((pair) => {
      const result = this.detectChange(pair.previous, pair.current);
      return result;
    });
  }

  /**
   * Check if a title change represents a promotion
   */
  isPromotion(previousTitle: string | null, currentTitle: string | null): boolean {
    if (!previousTitle || !currentTitle) {
      return false;
    }

    const prevLower = previousTitle.toLowerCase();
    const currLower = currentTitle.toLowerCase();

    // Check seniority keywords
    const prevSeniority = this.extractSeniority(prevLower);
    const currSeniority = this.extractSeniority(currLower);

    // Must have similar base role for seniority promotion
    if (currSeniority > prevSeniority && this.hasSimilarBaseRole(prevLower, currLower)) {
      return true;
    }

    // Check for level numbers (Engineer I -> Engineer II)
    const prevLevel = this.extractLevel(prevLower);
    const currLevel = this.extractLevel(currLower);

    if (prevLevel !== null && currLevel !== null && currLevel > prevLevel) {
      return true;
    }

    // Check for IC to manager transition within same domain
    if (this.isIndividualContributor(prevLower) && this.isManager(currLower)) {
      // Must be in same domain (engineering -> engineering manager)
      if (this.isSameDomain(prevLower, currLower)) {
        return true;
      }
    }

    return false;
  }

  /**
   * Normalize company name for comparison
   */
  normalizeCompanyName(company: string | null): string {
    if (!company) return '';

    let normalized = company
      .toLowerCase()
      .trim()
      // Remove punctuation but keep spaces for word boundaries
      .replace(/[,.'"-]/g, ' ');

    // Remove common legal suffixes only if they appear as separate words at the end
    // These patterns require the suffix to be preceded by a space
    const suffixPatterns = [
      /\s+incorporated\s*$/i,
      /\s+inc\s*$/i,
      /\s+llc\s*$/i,
      /\s+ltd\s*$/i,
      /\s+limited\s*$/i,
      /\s+corporation\s*$/i,
      /\s+company\s*$/i,
      /\s+plc\s*$/i,
    ];

    for (const pattern of suffixPatterns) {
      normalized = normalized.replace(pattern, '');
    }

    // Remove all spaces
    return normalized.replace(/\s+/g, '').trim();
  }

  /**
   * Normalize job title for comparison
   */
  private normalizeTitle(title: string | null): string {
    if (!title) return '';

    return title
      .toLowerCase()
      .trim()
      .replace(/[,.'"-]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /**
   * Extract seniority level from title
   */
  private extractSeniority(title: string): number {
    let maxLevel = -1;

    for (const [keyword, level] of Object.entries(SENIORITY_LEVELS)) {
      if (title.includes(keyword)) {
        maxLevel = Math.max(maxLevel, level);
      }
    }

    return maxLevel;
  }

  /**
   * Extract numeric level from title (I, II, III, 1, 2, 3, Level 4, etc.)
   */
  private extractLevel(title: string): number | null {
    // Check for Roman numerals
    const romanMatch = title.match(/\b(i{1,3}|iv|v)\b/);
    if (romanMatch) {
      const romanToNum: Record<string, number> = { i: 1, ii: 2, iii: 3, iv: 4, v: 5 };
      return romanToNum[romanMatch[1]] ?? null;
    }

    // Check for Level X or just numbers
    const levelMatch = title.match(/(?:level\s*)?(\d+)/);
    if (levelMatch) {
      return parseInt(levelMatch[1], 10);
    }

    return null;
  }

  /**
   * Check if title is individual contributor role
   */
  private isIndividualContributor(title: string): boolean {
    const icKeywords = [
      'engineer',
      'developer',
      'designer',
      'analyst',
      'specialist',
      'consultant',
      'architect',
      'scientist',
    ];
    const managerKeywords = ['manager', 'director', 'lead', 'head', 'chief', 'vp'];

    const hasIC = icKeywords.some((kw) => title.includes(kw));
    const hasManager = managerKeywords.some((kw) => title.includes(kw));

    return hasIC && !hasManager;
  }

  /**
   * Check if title is management role
   */
  private isManager(title: string): boolean {
    const managerKeywords = [
      'manager',
      'director',
      'lead',
      'head',
      'chief',
      'vp',
      'president',
      'supervisor',
    ];

    return managerKeywords.some((kw) => title.includes(kw));
  }

  /**
   * Check if two titles have similar base roles
   */
  private hasSimilarBaseRole(title1: string, title2: string): boolean {
    // Remove seniority keywords for comparison
    const seniorityKeywords = ['junior', 'senior', 'mid', 'staff', 'principal', 'lead', 'intern', 'trainee'];
    const cleanTitle = (t: string) =>
      seniorityKeywords.reduce((acc, kw) => acc.replace(new RegExp(`\\b${kw}\\b`, 'gi'), ''), t).trim();

    const clean1 = cleanTitle(title1);
    const clean2 = cleanTitle(title2);

    // If one is a subset of the other (e.g., "associate" vs "associate")
    if (clean1 === clean2 && clean1.length > 0) {
      return true;
    }

    // Check for common words (include shorter words for roles like "associate")
    const words1 = clean1.split(/\s+/).filter((w) => w.length > 2);
    const words2 = clean2.split(/\s+/).filter((w) => w.length > 2);

    // If any significant word overlaps, consider it similar
    if (words1.some((w) => words2.includes(w))) {
      return true;
    }

    // Also check if one title is contained in the other
    if (clean1.includes(clean2) || clean2.includes(clean1)) {
      return true;
    }

    return false;
  }

  /**
   * Check if two titles are in the same domain
   */
  private isSameDomain(title1: string, title2: string): boolean {
    const domains: Record<string, string[]> = {
      engineering: ['engineer', 'developer', 'programmer', 'architect', 'tech'],
      product: ['product'],
      design: ['design', 'ux', 'ui'],
      data: ['data', 'analytics', 'science'],
      marketing: ['marketing', 'growth'],
      sales: ['sales', 'account'],
      operations: ['operations', 'ops'],
      finance: ['finance', 'accounting'],
    };

    const getDomain = (title: string): string | null => {
      for (const [domain, keywords] of Object.entries(domains)) {
        if (keywords.some((kw) => title.includes(kw))) {
          return domain;
        }
      }
      return null;
    };

    const domain1 = getDomain(title1);
    const domain2 = getDomain(title2);

    // If we can't determine domains, don't assume same domain
    if (!domain1 || !domain2) {
      return false;
    }

    return domain1 === domain2;
  }

  /**
   * Calculate confidence for new job detection
   */
  private calculateNewJobConfidence(previous: ProfileSnapshot, current: ProfileSnapshot): number {
    let confidence = 0.9;

    // Both company and title present increases confidence
    if (current.company && current.jobTitle) {
      confidence = 0.95;
    }

    // First job (null previous) slightly lower confidence
    if (!previous.company && !previous.jobTitle) {
      confidence = 0.85;
    }

    return confidence;
  }

  /**
   * Calculate confidence for company change detection
   */
  private calculateCompanyChangeConfidence(
    previous: ProfileSnapshot,
    current: ProfileSnapshot
  ): number {
    // Leaving job (current is null) has lower confidence
    if (!current.company) {
      return 0.6;
    }

    // Starting new job (previous was null) has good confidence
    if (!previous.company) {
      return 0.85;
    }

    // Clear company change
    return 0.9;
  }

  /**
   * Calculate confidence for promotion detection
   */
  private calculatePromotionConfidence(
    previousTitle: string | null,
    currentTitle: string | null
  ): number {
    if (!previousTitle || !currentTitle) {
      return 0.5;
    }

    const prevLower = previousTitle.toLowerCase();
    const currLower = currentTitle.toLowerCase();

    // Explicit seniority change (junior -> senior)
    const prevSeniority = this.extractSeniority(prevLower);
    const currSeniority = this.extractSeniority(currLower);

    if (currSeniority - prevSeniority >= 2) {
      return 0.9; // Big jump in seniority
    }
    if (currSeniority > prevSeniority) {
      return 0.8;
    }

    // IC to manager transition
    if (this.isIndividualContributor(prevLower) && this.isManager(currLower)) {
      return 0.85;
    }

    // Level change
    const prevLevel = this.extractLevel(prevLower);
    const currLevel = this.extractLevel(currLower);
    if (prevLevel !== null && currLevel !== null && currLevel > prevLevel) {
      return 0.75;
    }

    return 0.7;
  }
}
