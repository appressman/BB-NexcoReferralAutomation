/**
 * LinkedIn DOM selectors
 *
 * Note: LinkedIn changes their DOM frequently. These selectors are configured
 * to be easily updated. Always handle selector failures gracefully.
 */

export const LINKEDIN_SELECTORS = {
  // Auth wall selectors
  authWall: {
    modalContainer: '[data-test-modal-id], .modal, [class*="modal"]',
    modalDismissButton:
      '[data-test-modal-close-btn], button[aria-label="Dismiss"], .modal-dismiss-btn, [class*="modal"] button[class*="close"]',
    modalCloseIcon: 'button.modal__dismiss, [data-tracking-control-name="public_profile_join-modal-dismiss"]',
    bannerDismiss: '[class*="contextual-sign-in-modal"] button, .sign-in-banner button[aria-label*="Dismiss"]',
    authWallOverlay: '.authwall-join-form, [class*="authwall"], [data-test*="authwall"]',
    signInPrompt:
      '[class*="sign-in-modal"], [class*="join-form"], [data-test*="sign-in"], .before-login-callout',
    softWallContent: '[class*="show-more-less-button"], .full-page-signup-cta',
    notNowButton: 'button:has-text("Not now"), button:has-text("Maybe later"), button:has-text("Skip")',
  },

  // Profile selectors for public profiles
  profile: {
    // Main profile card
    profileCard: '.pv-top-card, [class*="profile-card"], .top-card-layout',
    nameHeading:
      'h1.top-card-layout__title, h1[class*="text-heading"], .pv-top-card--list h1, .top-card__title',
    headline:
      '.top-card-layout__headline, .pv-top-card--list .text-body-medium, .top-card__subline-item',
    location: '.top-card-layout__first-subline, .top-card__subline-item--bullet, .pv-top-card--list .pb2',

    // About section
    aboutSection: '#about, section.summary, [class*="about-section"]',
    aboutText: '.pv-about__summary-text, [class*="about"] .pv-shared-text-with-see-more span',

    // Experience section
    experienceSection: '#experience, section.experience, [data-section="experience"]',
    experienceItem:
      '.experience-item, .pv-position-entity, [class*="experience-group-position"], li[class*="experience"]',
    experienceTitle:
      '.experience-item__title, .pv-position-entity__title, .t-bold span[aria-hidden="true"]',
    experienceCompany:
      '.experience-item__subtitle, .pv-position-entity__company-name, .t-normal span[aria-hidden="true"]',
    experienceDates: '.experience-item__duration, .pv-entity__dates, [class*="date-range"]',
    experienceLocation: '.experience-item__location, .pv-entity__location span',
    experienceDescription: '.experience-item__description, .pv-entity__description',

    // Education section
    educationSection: '#education, section.education, [data-section="education"]',
    educationItem: '.education-item, .pv-education-entity, li[class*="education"]',
    educationSchool:
      '.education-item__school-name, .pv-education-entity__school-name, [class*="school-name"]',
    educationDegree:
      '.education-item__degree-info, .pv-education-entity__degree-name, [class*="degree"]',
    educationDates: '.education-item__dates, .pv-education-entity__dates, [class*="date-range"]',

    // Skills section
    skillsSection: '#skills, section.skills, [data-section="skills"]',
    skillItem: '.skill-item, .pv-skill-category-entity__name, [class*="skill"] span',

    // Connection count
    connectionCount: '.top-card__subline-item--connections, [class*="connection"]',

    // Content loading indicators
    loadingIndicator: '[class*="loading"], .artdeco-loader, [aria-busy="true"]',
    seeMoreButton:
      '[class*="show-more-less-button"], button.pv-top-card-v3-section-list__link, .inline-show-more-text__button',
  },

  // Common action elements
  actions: {
    scrollContainer: 'main, .core-rail',
    loadMoreButton:
      'button[aria-label*="Show more"], button.pv-top-card-section-list__see-more-btn',
  },
} as const;

/**
 * URL patterns for LinkedIn
 */
export const LINKEDIN_URL_PATTERNS = {
  profile: /linkedin\.com\/in\/([a-zA-Z0-9\-_%]+)/,
  companyPage: /linkedin\.com\/company\/([a-zA-Z0-9\-_%]+)/,
  publicProfile: /linkedin\.com\/pub\/([a-zA-Z0-9\-_%]+)/,
} as const;

/**
 * Extract LinkedIn ID from URL
 */
export function extractLinkedInId(url: string): string | null {
  const profileMatch = url.match(LINKEDIN_URL_PATTERNS.profile);
  if (profileMatch) {
    return profileMatch[1];
  }

  const publicMatch = url.match(LINKEDIN_URL_PATTERNS.publicProfile);
  if (publicMatch) {
    return publicMatch[1];
  }

  return null;
}

/**
 * Validate if a URL is a LinkedIn profile URL
 */
export function isLinkedInProfileUrl(url: string): boolean {
  return (
    LINKEDIN_URL_PATTERNS.profile.test(url) || LINKEDIN_URL_PATTERNS.publicProfile.test(url)
  );
}

/**
 * Get the public profile URL format
 */
export function getPublicProfileUrl(linkedInId: string): string {
  return `https://www.linkedin.com/in/${linkedInId}/`;
}
