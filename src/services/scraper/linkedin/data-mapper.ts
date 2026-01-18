/**
 * Maps LinkedIn profile data to Contact input format
 */

import type { CreateContactInput } from '../../../domain/contact/types.js';
import type { LinkedInProfile } from './types.js';

/**
 * Map a LinkedIn profile to a CreateContactInput
 */
export function mapLinkedInToContact(profile: LinkedInProfile): CreateContactInput {
  return {
    name: profile.name,
    firstName: profile.firstName,
    lastName: profile.lastName,
    email: null, // LinkedIn doesn't expose email publicly
    phone: null, // LinkedIn doesn't expose phone publicly
    company: profile.currentCompany,
    jobTitle: profile.currentTitle,
    linkedInId: profile.linkedInId,
    linkedInUrl: profile.linkedInUrl,
    estimatedBirthYear: null, // Not available from LinkedIn
    location: profile.location,
    source: 'linkedin',
    sourceId: profile.linkedInId,
    metadata: {
      headline: profile.headline,
      about: profile.about,
      connectionCount: profile.connectionCount,
      experience: profile.experience,
      education: profile.education,
      skills: profile.skills,
      scrapedAt: profile.scrapedAt,
    },
    lastInteractionAt: new Date(profile.scrapedAt),
  };
}

/**
 * Map multiple LinkedIn profiles to Contact inputs
 */
export function mapLinkedInProfilesToContacts(
  profiles: LinkedInProfile[]
): CreateContactInput[] {
  return profiles.map(mapLinkedInToContact);
}

/**
 * Extract contact-relevant changes from two profiles
 */
export function detectProfileChanges(
  oldProfile: LinkedInProfile,
  newProfile: LinkedInProfile
): ProfileChanges {
  const changes: ProfileChanges = {
    hasChanges: false,
    titleChanged: false,
    companyChanged: false,
    locationChanged: false,
    newExperience: [],
    newEducation: [],
    newSkills: [],
  };

  // Check title change
  if (oldProfile.currentTitle !== newProfile.currentTitle) {
    changes.titleChanged = true;
    changes.hasChanges = true;
  }

  // Check company change
  if (oldProfile.currentCompany !== newProfile.currentCompany) {
    changes.companyChanged = true;
    changes.hasChanges = true;
  }

  // Check location change
  if (oldProfile.location !== newProfile.location) {
    changes.locationChanged = true;
    changes.hasChanges = true;
  }

  // Check for new experience entries
  const oldCompanies = new Set(oldProfile.experience.map((e) => `${e.company}-${e.title}`));
  for (const exp of newProfile.experience) {
    const key = `${exp.company}-${exp.title}`;
    if (!oldCompanies.has(key)) {
      changes.newExperience.push(exp);
      changes.hasChanges = true;
    }
  }

  // Check for new education entries
  const oldSchools = new Set(oldProfile.education.map((e) => e.school));
  for (const edu of newProfile.education) {
    if (!oldSchools.has(edu.school)) {
      changes.newEducation.push(edu);
      changes.hasChanges = true;
    }
  }

  // Check for new skills
  const oldSkills = new Set(oldProfile.skills);
  for (const skill of newProfile.skills) {
    if (!oldSkills.has(skill)) {
      changes.newSkills.push(skill);
      changes.hasChanges = true;
    }
  }

  return changes;
}

export interface ProfileChanges {
  hasChanges: boolean;
  titleChanged: boolean;
  companyChanged: boolean;
  locationChanged: boolean;
  newExperience: LinkedInProfile['experience'];
  newEducation: LinkedInProfile['education'];
  newSkills: string[];
}
