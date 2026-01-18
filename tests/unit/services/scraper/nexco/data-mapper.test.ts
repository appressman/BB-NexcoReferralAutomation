import { describe, it, expect } from 'vitest';
import {
  mapNexcoToContact,
  mapNexcoProfilesToContacts,
  detectNexcoProfileChanges,
  mergeWithExistingContact,
} from '../../../../../src/services/scraper/nexco/data-mapper.js';
import type { NexcoMemberProfile } from '../../../../../src/services/scraper/nexco/types.js';
import type { CreateContactInput } from '../../../../../src/domain/contact/types.js';

// Helper to create a basic profile
function createProfile(overrides: Partial<NexcoMemberProfile> = {}): NexcoMemberProfile {
  return {
    nexcoId: 'john-doe',
    nexcoUrl: 'https://www.nexco.com/members/john-doe',
    name: 'John Doe',
    firstName: 'John',
    lastName: 'Doe',
    company: 'Acme Corp',
    profession: 'Software Engineer',
    email: 'john@example.com',
    phone: '+15551234567',
    location: 'Boston, MA',
    chapter: 'NOVA Core',
    memberSince: 'January 2020',
    bio: 'Experienced software developer',
    specialties: ['JavaScript', 'React', 'Node.js'],
    linkedInUrl: 'https://www.linkedin.com/in/johndoe/',
    websiteUrl: 'https://johndoe.com',
    profileImageUrl: 'https://nexco.com/images/john.jpg',
    scrapedAt: Date.now(),
    ...overrides,
  };
}

describe('mapNexcoToContact', () => {
  it('should map basic profile info', () => {
    const profile = createProfile();
    const contact = mapNexcoToContact(profile);

    expect(contact.name).toBe('John Doe');
    expect(contact.firstName).toBe('John');
    expect(contact.lastName).toBe('Doe');
    expect(contact.company).toBe('Acme Corp');
    expect(contact.jobTitle).toBe('Software Engineer');
  });

  it('should map contact info', () => {
    const profile = createProfile();
    const contact = mapNexcoToContact(profile);

    expect(contact.email).toBe('john@example.com');
    expect(contact.phone).toBe('+15551234567');
    expect(contact.location).toBe('Boston, MA');
  });

  it('should map LinkedIn info', () => {
    const profile = createProfile();
    const contact = mapNexcoToContact(profile);

    expect(contact.linkedInUrl).toBe('https://www.linkedin.com/in/johndoe/');
    expect(contact.linkedInId).toBe('johndoe');
  });

  it('should set source to nexco', () => {
    const profile = createProfile();
    const contact = mapNexcoToContact(profile);

    expect(contact.source).toBe('nexco');
    expect(contact.sourceId).toBe('john-doe');
  });

  it('should include metadata', () => {
    const profile = createProfile();
    const contact = mapNexcoToContact(profile);

    expect(contact.metadata).toBeDefined();
    expect(contact.metadata?.nexcoUrl).toBe('https://www.nexco.com/members/john-doe');
    expect(contact.metadata?.chapter).toBe('NOVA Core');
    expect(contact.metadata?.memberSince).toBe('January 2020');
    expect(contact.metadata?.bio).toBe('Experienced software developer');
    expect(contact.metadata?.specialties).toEqual(['JavaScript', 'React', 'Node.js']);
  });

  it('should set lastInteractionAt from scrapedAt', () => {
    const scrapedAt = Date.now() - 1000;
    const profile = createProfile({ scrapedAt });
    const contact = mapNexcoToContact(profile);

    expect(contact.lastInteractionAt).toBeInstanceOf(Date);
    expect(contact.lastInteractionAt?.getTime()).toBe(scrapedAt);
  });

  it('should handle null values', () => {
    const profile = createProfile({
      company: null,
      profession: null,
      email: null,
      phone: null,
      linkedInUrl: null,
    });
    const contact = mapNexcoToContact(profile);

    expect(contact.company).toBeNull();
    expect(contact.jobTitle).toBeNull();
    expect(contact.email).toBeNull();
    expect(contact.phone).toBeNull();
    expect(contact.linkedInUrl).toBeNull();
    expect(contact.linkedInId).toBeNull();
  });

  it('should extract LinkedIn ID from various URL formats', () => {
    const profile1 = createProfile({ linkedInUrl: 'https://www.linkedin.com/in/jane-smith/' });
    expect(mapNexcoToContact(profile1).linkedInId).toBe('jane-smith');

    const profile2 = createProfile({ linkedInUrl: 'https://linkedin.com/in/bob123' });
    expect(mapNexcoToContact(profile2).linkedInId).toBe('bob123');
  });
});

describe('mapNexcoProfilesToContacts', () => {
  it('should map multiple profiles', () => {
    const profiles = [
      createProfile({ name: 'John Doe', nexcoId: 'john-doe' }),
      createProfile({ name: 'Jane Smith', nexcoId: 'jane-smith' }),
    ];

    const contacts = mapNexcoProfilesToContacts(profiles);

    expect(contacts).toHaveLength(2);
    expect(contacts[0].name).toBe('John Doe');
    expect(contacts[1].name).toBe('Jane Smith');
  });

  it('should return empty array for empty input', () => {
    const contacts = mapNexcoProfilesToContacts([]);
    expect(contacts).toEqual([]);
  });
});

describe('detectNexcoProfileChanges', () => {
  it('should detect no changes for identical profiles', () => {
    const profile = createProfile();
    const changes = detectNexcoProfileChanges(profile, profile);

    expect(changes.hasChanges).toBe(false);
    expect(changes.companyChanged).toBe(false);
    expect(changes.professionChanged).toBe(false);
    expect(changes.locationChanged).toBe(false);
    expect(changes.emailChanged).toBe(false);
    expect(changes.phoneChanged).toBe(false);
    expect(changes.chapterChanged).toBe(false);
    expect(changes.newSpecialties).toEqual([]);
  });

  it('should detect company change', () => {
    const oldProfile = createProfile({ company: 'OldCorp' });
    const newProfile = createProfile({ company: 'NewCorp' });

    const changes = detectNexcoProfileChanges(oldProfile, newProfile);

    expect(changes.hasChanges).toBe(true);
    expect(changes.companyChanged).toBe(true);
  });

  it('should detect profession change', () => {
    const oldProfile = createProfile({ profession: 'Engineer' });
    const newProfile = createProfile({ profession: 'CTO' });

    const changes = detectNexcoProfileChanges(oldProfile, newProfile);

    expect(changes.hasChanges).toBe(true);
    expect(changes.professionChanged).toBe(true);
  });

  it('should detect location change', () => {
    const oldProfile = createProfile({ location: 'Boston' });
    const newProfile = createProfile({ location: 'New York' });

    const changes = detectNexcoProfileChanges(oldProfile, newProfile);

    expect(changes.hasChanges).toBe(true);
    expect(changes.locationChanged).toBe(true);
  });

  it('should detect email change', () => {
    const oldProfile = createProfile({ email: 'old@example.com' });
    const newProfile = createProfile({ email: 'new@example.com' });

    const changes = detectNexcoProfileChanges(oldProfile, newProfile);

    expect(changes.hasChanges).toBe(true);
    expect(changes.emailChanged).toBe(true);
  });

  it('should detect phone change', () => {
    const oldProfile = createProfile({ phone: '+1111111111' });
    const newProfile = createProfile({ phone: '+2222222222' });

    const changes = detectNexcoProfileChanges(oldProfile, newProfile);

    expect(changes.hasChanges).toBe(true);
    expect(changes.phoneChanged).toBe(true);
  });

  it('should detect chapter change', () => {
    const oldProfile = createProfile({ chapter: 'Chapter A' });
    const newProfile = createProfile({ chapter: 'Chapter B' });

    const changes = detectNexcoProfileChanges(oldProfile, newProfile);

    expect(changes.hasChanges).toBe(true);
    expect(changes.chapterChanged).toBe(true);
  });

  it('should detect new specialties', () => {
    const oldProfile = createProfile({ specialties: ['JavaScript'] });
    const newProfile = createProfile({ specialties: ['JavaScript', 'Python', 'Go'] });

    const changes = detectNexcoProfileChanges(oldProfile, newProfile);

    expect(changes.hasChanges).toBe(true);
    expect(changes.newSpecialties).toEqual(['Python', 'Go']);
  });

  it('should not flag removed specialties', () => {
    const oldProfile = createProfile({ specialties: ['JavaScript', 'Python'] });
    const newProfile = createProfile({ specialties: ['JavaScript'] });

    const changes = detectNexcoProfileChanges(oldProfile, newProfile);

    expect(changes.hasChanges).toBe(false);
    expect(changes.newSpecialties).toEqual([]);
  });
});

describe('mergeWithExistingContact', () => {
  it('should fill in missing email from neXco', () => {
    const existingContact: CreateContactInput = {
      name: 'John Doe',
      firstName: 'John',
      lastName: 'Doe',
      email: null,
      phone: null,
      company: null,
      jobTitle: null,
      linkedInId: 'johndoe',
      linkedInUrl: 'https://linkedin.com/in/johndoe',
      estimatedBirthYear: null,
      location: null,
      source: 'linkedin',
      sourceId: 'johndoe',
      metadata: {},
      lastInteractionAt: new Date(),
    };

    const nexcoProfile = createProfile({ email: 'john@example.com' });
    const merged = mergeWithExistingContact(existingContact, nexcoProfile);

    expect(merged.email).toBe('john@example.com');
  });

  it('should fill in missing phone from neXco', () => {
    const existingContact: CreateContactInput = {
      name: 'John Doe',
      firstName: 'John',
      lastName: 'Doe',
      email: 'john@example.com',
      phone: null,
      company: null,
      jobTitle: null,
      linkedInId: 'johndoe',
      linkedInUrl: 'https://linkedin.com/in/johndoe',
      estimatedBirthYear: null,
      location: null,
      source: 'linkedin',
      sourceId: 'johndoe',
      metadata: {},
      lastInteractionAt: new Date(),
    };

    const nexcoProfile = createProfile({ phone: '+15551234567' });
    const merged = mergeWithExistingContact(existingContact, nexcoProfile);

    expect(merged.phone).toBe('+15551234567');
  });

  it('should not overwrite existing email', () => {
    const existingContact: CreateContactInput = {
      name: 'John Doe',
      firstName: 'John',
      lastName: 'Doe',
      email: 'existing@example.com',
      phone: null,
      company: null,
      jobTitle: null,
      linkedInId: 'johndoe',
      linkedInUrl: 'https://linkedin.com/in/johndoe',
      estimatedBirthYear: null,
      location: null,
      source: 'linkedin',
      sourceId: 'johndoe',
      metadata: {},
      lastInteractionAt: new Date(),
    };

    const nexcoProfile = createProfile({ email: 'new@example.com' });
    const merged = mergeWithExistingContact(existingContact, nexcoProfile);

    expect(merged.email).toBe('existing@example.com');
  });

  it('should merge metadata', () => {
    const existingContact: CreateContactInput = {
      name: 'John Doe',
      firstName: 'John',
      lastName: 'Doe',
      email: null,
      phone: null,
      company: null,
      jobTitle: null,
      linkedInId: 'johndoe',
      linkedInUrl: 'https://linkedin.com/in/johndoe',
      estimatedBirthYear: null,
      location: null,
      source: 'linkedin',
      sourceId: 'johndoe',
      metadata: { linkedInHeadline: 'Engineer at Corp' },
      lastInteractionAt: new Date(),
    };

    const nexcoProfile = createProfile({ chapter: 'NOVA Core' });
    const merged = mergeWithExistingContact(existingContact, nexcoProfile);

    expect(merged.metadata?.linkedInHeadline).toBe('Engineer at Corp');
    expect(merged.metadata?.chapter).toBe('NOVA Core');
    expect(merged.metadata?.nexcoUrl).toBeDefined();
  });

  it('should update lastInteractionAt to latest', () => {
    const oldDate = new Date('2023-01-01');
    const existingContact: CreateContactInput = {
      name: 'John Doe',
      firstName: 'John',
      lastName: 'Doe',
      email: null,
      phone: null,
      company: null,
      jobTitle: null,
      linkedInId: 'johndoe',
      linkedInUrl: 'https://linkedin.com/in/johndoe',
      estimatedBirthYear: null,
      location: null,
      source: 'linkedin',
      sourceId: 'johndoe',
      metadata: {},
      lastInteractionAt: oldDate,
    };

    const newScrapedAt = Date.now();
    const nexcoProfile = createProfile({ scrapedAt: newScrapedAt });
    const merged = mergeWithExistingContact(existingContact, nexcoProfile);

    expect(merged.lastInteractionAt?.getTime()).toBe(newScrapedAt);
  });

  it('should use neXco company if existing is null', () => {
    const existingContact: CreateContactInput = {
      name: 'John Doe',
      firstName: 'John',
      lastName: 'Doe',
      email: null,
      phone: null,
      company: null,
      jobTitle: null,
      linkedInId: 'johndoe',
      linkedInUrl: 'https://linkedin.com/in/johndoe',
      estimatedBirthYear: null,
      location: null,
      source: 'linkedin',
      sourceId: 'johndoe',
      metadata: {},
      lastInteractionAt: new Date(),
    };

    const nexcoProfile = createProfile({ company: 'neXco Company' });
    const merged = mergeWithExistingContact(existingContact, nexcoProfile);

    expect(merged.company).toBe('neXco Company');
  });
});
