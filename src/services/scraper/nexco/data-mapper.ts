/**
 * Maps neXco profile data to Contact input format
 */

import type { CreateContactInput } from '../../../domain/contact/types.js';
import type { NexcoMemberProfile } from './types.js';

/**
 * Map a neXco member profile to a CreateContactInput
 */
export function mapNexcoToContact(profile: NexcoMemberProfile): CreateContactInput {
  return {
    name: profile.name,
    firstName: profile.firstName,
    lastName: profile.lastName,
    email: profile.email,
    phone: profile.phone,
    company: profile.company,
    jobTitle: profile.profession,
    linkedInId: extractLinkedInIdFromUrl(profile.linkedInUrl),
    linkedInUrl: profile.linkedInUrl,
    estimatedBirthYear: null,
    location: profile.location,
    source: 'nexco',
    sourceId: profile.nexcoId,
    metadata: {
      nexcoUrl: profile.nexcoUrl,
      chapter: profile.chapter,
      memberSince: profile.memberSince,
      bio: profile.bio,
      specialties: profile.specialties,
      websiteUrl: profile.websiteUrl,
      profileImageUrl: profile.profileImageUrl,
      scrapedAt: profile.scrapedAt,
    },
    lastInteractionAt: new Date(profile.scrapedAt),
  };
}

/**
 * Map multiple neXco profiles to Contact inputs
 */
export function mapNexcoProfilesToContacts(
  profiles: NexcoMemberProfile[]
): CreateContactInput[] {
  return profiles.map(mapNexcoToContact);
}

/**
 * Extract LinkedIn ID from URL
 */
function extractLinkedInIdFromUrl(url: string | null): string | null {
  if (!url) return null;

  const match = url.match(/linkedin\.com\/in\/([a-zA-Z0-9\-_%]+)/);
  return match ? match[1] : null;
}

/**
 * Detect changes between two neXco profiles
 */
export function detectNexcoProfileChanges(
  oldProfile: NexcoMemberProfile,
  newProfile: NexcoMemberProfile
): NexcoProfileChanges {
  const changes: NexcoProfileChanges = {
    hasChanges: false,
    companyChanged: false,
    professionChanged: false,
    locationChanged: false,
    emailChanged: false,
    phoneChanged: false,
    chapterChanged: false,
    newSpecialties: [],
  };

  // Check company change
  if (oldProfile.company !== newProfile.company) {
    changes.companyChanged = true;
    changes.hasChanges = true;
  }

  // Check profession change
  if (oldProfile.profession !== newProfile.profession) {
    changes.professionChanged = true;
    changes.hasChanges = true;
  }

  // Check location change
  if (oldProfile.location !== newProfile.location) {
    changes.locationChanged = true;
    changes.hasChanges = true;
  }

  // Check email change
  if (oldProfile.email !== newProfile.email) {
    changes.emailChanged = true;
    changes.hasChanges = true;
  }

  // Check phone change
  if (oldProfile.phone !== newProfile.phone) {
    changes.phoneChanged = true;
    changes.hasChanges = true;
  }

  // Check chapter change
  if (oldProfile.chapter !== newProfile.chapter) {
    changes.chapterChanged = true;
    changes.hasChanges = true;
  }

  // Check for new specialties
  const oldSpecialties = new Set(oldProfile.specialties);
  for (const specialty of newProfile.specialties) {
    if (!oldSpecialties.has(specialty)) {
      changes.newSpecialties.push(specialty);
      changes.hasChanges = true;
    }
  }

  return changes;
}

/**
 * Merge neXco data with existing contact data
 * neXco data can supplement LinkedIn data with email/phone
 */
export function mergeWithExistingContact(
  existingContact: CreateContactInput,
  nexcoProfile: NexcoMemberProfile
): CreateContactInput {
  return {
    ...existingContact,
    // Update email/phone if we have them from neXco and didn't have them before
    email: existingContact.email ?? nexcoProfile.email,
    phone: existingContact.phone ?? nexcoProfile.phone,
    // neXco might have more accurate company info for members
    company: nexcoProfile.company ?? existingContact.company,
    // Merge metadata
    metadata: {
      ...existingContact.metadata,
      nexcoUrl: nexcoProfile.nexcoUrl,
      chapter: nexcoProfile.chapter,
      memberSince: nexcoProfile.memberSince,
      specialties: nexcoProfile.specialties,
    },
    // Update last interaction
    lastInteractionAt: new Date(Math.max(
      existingContact.lastInteractionAt?.getTime() ?? 0,
      nexcoProfile.scrapedAt
    )),
  };
}

export interface NexcoProfileChanges {
  hasChanges: boolean;
  companyChanged: boolean;
  professionChanged: boolean;
  locationChanged: boolean;
  emailChanged: boolean;
  phoneChanged: boolean;
  chapterChanged: boolean;
  newSpecialties: string[];
}
