/**
 * LinkedIn scraper types
 */

export interface LinkedInProfile {
  linkedInUrl: string;
  linkedInId: string | null;
  name: string;
  firstName: string | null;
  lastName: string | null;
  headline: string | null;
  location: string | null;
  about: string | null;
  currentCompany: string | null;
  currentTitle: string | null;
  connectionCount: string | null;
  experience: ExperienceEntry[];
  education: EducationEntry[];
  skills: string[];
  scrapedAt: number;
}

export interface ExperienceEntry {
  title: string;
  company: string;
  location: string | null;
  startDate: string | null;
  endDate: string | null;
  description: string | null;
  isCurrent: boolean;
}

export interface EducationEntry {
  school: string;
  degree: string | null;
  field: string | null;
  startYear: number | null;
  endYear: number | null;
}

export interface ScraperOptions {
  maxRetries: number;
}

export interface ScrapeResult {
  success: boolean;
  profile: LinkedInProfile | null;
  error?: string;
  authWallEncountered: boolean;
}
