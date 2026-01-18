/**
 * neXco DOM selectors
 *
 * Note: These selectors are configured for the neXco member platform.
 * Update as needed if the platform changes.
 */

export const NEXCO_SELECTORS = {
  // Auth selectors
  auth: {
    loginForm: 'form[action*="login"], #login-form, .login-form',
    emailInput: 'input[type="email"], input[name="email"], #email',
    passwordInput: 'input[type="password"], input[name="password"], #password',
    submitButton: 'button[type="submit"], input[type="submit"], .login-btn',
    loggedInIndicator: '.user-menu, .profile-link, [data-user-logged-in]',
    loginError: '.error-message, .alert-danger, .login-error',
  },

  // Member directory selectors
  directory: {
    memberList: '.member-list, .members-grid, #member-directory',
    memberCard: '.member-card, .member-item, .directory-member',
    memberLink: '.member-card a, .member-item a, .member-name a',
    pagination: '.pagination, .page-navigation',
    nextPage: '.pagination .next, a[rel="next"], .next-page',
    searchInput: 'input[name="search"], .member-search input, #member-search',
    chapterFilter: 'select[name="chapter"], .chapter-filter, #chapter-select',
    totalCount: '.member-count, .results-count, .total-members',
  },

  // Member profile selectors
  profile: {
    container: '.member-profile, .profile-container, #member-profile',
    name: '.member-name, .profile-name, h1.name, .member-profile h1',
    company: '.member-company, .company-name, .business-name',
    profession: '.member-profession, .profession, .job-title, .title',
    email: '.member-email, a[href^="mailto:"], .contact-email',
    phone: '.member-phone, a[href^="tel:"], .contact-phone',
    location: '.member-location, .location, .address',
    chapter: '.member-chapter, .chapter-name, .chapter-badge',
    memberSince: '.member-since, .join-date, .membership-date',
    bio: '.member-bio, .biography, .about-me, .description',
    specialties: '.specialties li, .skills li, .expertise-item, .specialty-tag',
    linkedIn: 'a[href*="linkedin.com"], .linkedin-link',
    website: '.website-link, a[rel="website"], .member-website a',
    profileImage: '.profile-image img, .member-photo img, .avatar img',
  },

  // Chapter selectors
  chapter: {
    container: '.chapter-page, .chapter-details, #chapter',
    name: '.chapter-name, h1.chapter-title, .chapter-header h1',
    region: '.chapter-region, .region-name',
    memberCount: '.member-count, .chapter-members-count',
    memberList: '.chapter-members, .members-list',
  },
} as const;

/**
 * neXco URL patterns
 */
export const NEXCO_URL_PATTERNS = {
  base: /nexco\.com|nexcoglobal\.com|nexconetwork\.com/i,
  memberProfile: /\/members?\/([a-zA-Z0-9\-_]+)/i,
  chapter: /\/chapters?\/([a-zA-Z0-9\-_]+)/i,
  directory: /\/directory|\/members$/i,
  login: /\/login|\/signin/i,
} as const;

/**
 * Extract neXco member ID from URL
 */
export function extractNexcoId(url: string): string | null {
  // Must be a neXco domain
  if (!NEXCO_URL_PATTERNS.base.test(url)) {
    return null;
  }
  const match = url.match(NEXCO_URL_PATTERNS.memberProfile);
  return match ? match[1] : null;
}

/**
 * Extract chapter ID from URL
 */
export function extractChapterId(url: string): string | null {
  const match = url.match(NEXCO_URL_PATTERNS.chapter);
  return match ? match[1] : null;
}

/**
 * Validate if URL is a neXco member profile URL
 */
export function isNexcoProfileUrl(url: string): boolean {
  return NEXCO_URL_PATTERNS.base.test(url) && NEXCO_URL_PATTERNS.memberProfile.test(url);
}

/**
 * Validate if URL is a neXco chapter URL
 */
export function isNexcoChapterUrl(url: string): boolean {
  return NEXCO_URL_PATTERNS.base.test(url) && NEXCO_URL_PATTERNS.chapter.test(url);
}

/**
 * Check if URL is a neXco domain
 */
export function isNexcoDomain(url: string): boolean {
  return NEXCO_URL_PATTERNS.base.test(url);
}
