/**
 * neXco scraper types
 */

export interface NexcoMemberProfile {
  nexcoId: string;
  nexcoUrl: string;
  name: string;
  firstName: string | null;
  lastName: string | null;
  company: string | null;
  profession: string | null;
  email: string | null;
  phone: string | null;
  location: string | null;
  chapter: string | null;
  memberSince: string | null;
  bio: string | null;
  specialties: string[];
  linkedInUrl: string | null;
  websiteUrl: string | null;
  profileImageUrl: string | null;
  scrapedAt: number;
}

export interface NexcoChapter {
  id: string;
  name: string;
  region: string | null;
  memberCount: number | null;
}

export interface NexcoScraperOptions {
  maxRetries: number;
  chapterFilter?: string[];
}

export interface NexcoScrapeResult {
  success: boolean;
  profile: NexcoMemberProfile | null;
  error?: string;
  requiresAuth: boolean;
}

export interface NexcoChapterScrapeResult {
  success: boolean;
  chapter: NexcoChapter | null;
  members: NexcoMemberProfile[];
  error?: string;
}

export interface NexcoCredentials {
  email: string;
  password: string;
}
