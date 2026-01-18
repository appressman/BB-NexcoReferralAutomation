import { describe, it, expect } from 'vitest';
import {
  mapLinkedInToContact,
  mapLinkedInProfilesToContacts,
  detectProfileChanges,
} from '../../../../../src/services/scraper/linkedin/data-mapper.js';
import type { LinkedInProfile } from '../../../../../src/services/scraper/linkedin/types.js';

// Helper to create a basic profile
function createProfile(overrides: Partial<LinkedInProfile> = {}): LinkedInProfile {
  return {
    linkedInUrl: 'https://www.linkedin.com/in/johndoe/',
    linkedInId: 'johndoe',
    name: 'John Doe',
    firstName: 'John',
    lastName: 'Doe',
    headline: 'Software Engineer at TechCorp',
    location: 'San Francisco, CA',
    about: 'Passionate about technology',
    currentCompany: 'TechCorp',
    currentTitle: 'Software Engineer',
    connectionCount: '500+',
    experience: [
      {
        title: 'Software Engineer',
        company: 'TechCorp',
        location: 'San Francisco',
        startDate: 'Jan 2020',
        endDate: null,
        description: 'Building things',
        isCurrent: true,
      },
    ],
    education: [
      {
        school: 'MIT',
        degree: 'BS',
        field: 'Computer Science',
        startYear: 2016,
        endYear: 2020,
      },
    ],
    skills: ['JavaScript', 'TypeScript', 'Node.js'],
    scrapedAt: Date.now(),
    ...overrides,
  };
}

describe('mapLinkedInToContact', () => {
  it('should map basic profile info', () => {
    const profile = createProfile();
    const contact = mapLinkedInToContact(profile);

    expect(contact.name).toBe('John Doe');
    expect(contact.firstName).toBe('John');
    expect(contact.lastName).toBe('Doe');
    expect(contact.company).toBe('TechCorp');
    expect(contact.jobTitle).toBe('Software Engineer');
  });

  it('should map LinkedIn identifiers', () => {
    const profile = createProfile();
    const contact = mapLinkedInToContact(profile);

    expect(contact.linkedInId).toBe('johndoe');
    expect(contact.linkedInUrl).toBe('https://www.linkedin.com/in/johndoe/');
  });

  it('should set source to linkedin', () => {
    const profile = createProfile();
    const contact = mapLinkedInToContact(profile);

    expect(contact.source).toBe('linkedin');
    expect(contact.sourceId).toBe('johndoe');
  });

  it('should map location', () => {
    const profile = createProfile({ location: 'New York, NY' });
    const contact = mapLinkedInToContact(profile);

    expect(contact.location).toBe('New York, NY');
  });

  it('should set email and phone to null', () => {
    const profile = createProfile();
    const contact = mapLinkedInToContact(profile);

    expect(contact.email).toBeNull();
    expect(contact.phone).toBeNull();
  });

  it('should set estimatedBirthYear to null', () => {
    const profile = createProfile();
    const contact = mapLinkedInToContact(profile);

    expect(contact.estimatedBirthYear).toBeNull();
  });

  it('should include metadata', () => {
    const profile = createProfile({
      headline: 'CEO at Startup',
      about: 'Building the future',
      connectionCount: '1000+',
    });
    const contact = mapLinkedInToContact(profile);

    expect(contact.metadata).toBeDefined();
    expect(contact.metadata?.headline).toBe('CEO at Startup');
    expect(contact.metadata?.about).toBe('Building the future');
    expect(contact.metadata?.connectionCount).toBe('1000+');
  });

  it('should include experience in metadata', () => {
    const profile = createProfile();
    const contact = mapLinkedInToContact(profile);

    expect(contact.metadata?.experience).toEqual(profile.experience);
  });

  it('should include education in metadata', () => {
    const profile = createProfile();
    const contact = mapLinkedInToContact(profile);

    expect(contact.metadata?.education).toEqual(profile.education);
  });

  it('should include skills in metadata', () => {
    const profile = createProfile();
    const contact = mapLinkedInToContact(profile);

    expect(contact.metadata?.skills).toEqual(['JavaScript', 'TypeScript', 'Node.js']);
  });

  it('should set lastInteractionAt from scrapedAt', () => {
    const scrapedAt = Date.now() - 1000;
    const profile = createProfile({ scrapedAt });
    const contact = mapLinkedInToContact(profile);

    expect(contact.lastInteractionAt).toBeInstanceOf(Date);
    expect(contact.lastInteractionAt?.getTime()).toBe(scrapedAt);
  });

  it('should handle missing current job', () => {
    const profile = createProfile({
      currentCompany: null,
      currentTitle: null,
    });
    const contact = mapLinkedInToContact(profile);

    expect(contact.company).toBeNull();
    expect(contact.jobTitle).toBeNull();
  });

  it('should handle null firstName and lastName', () => {
    const profile = createProfile({
      firstName: null,
      lastName: null,
    });
    const contact = mapLinkedInToContact(profile);

    expect(contact.firstName).toBeNull();
    expect(contact.lastName).toBeNull();
  });
});

describe('mapLinkedInProfilesToContacts', () => {
  it('should map multiple profiles', () => {
    const profiles = [
      createProfile({ name: 'John Doe', linkedInId: 'johndoe' }),
      createProfile({ name: 'Jane Smith', linkedInId: 'janesmith' }),
    ];

    const contacts = mapLinkedInProfilesToContacts(profiles);

    expect(contacts).toHaveLength(2);
    expect(contacts[0].name).toBe('John Doe');
    expect(contacts[1].name).toBe('Jane Smith');
  });

  it('should return empty array for empty input', () => {
    const contacts = mapLinkedInProfilesToContacts([]);

    expect(contacts).toEqual([]);
  });
});

describe('detectProfileChanges', () => {
  it('should detect no changes for identical profiles', () => {
    const profile = createProfile();
    const changes = detectProfileChanges(profile, profile);

    expect(changes.hasChanges).toBe(false);
    expect(changes.titleChanged).toBe(false);
    expect(changes.companyChanged).toBe(false);
    expect(changes.locationChanged).toBe(false);
    expect(changes.newExperience).toEqual([]);
    expect(changes.newEducation).toEqual([]);
    expect(changes.newSkills).toEqual([]);
  });

  it('should detect title change', () => {
    const oldProfile = createProfile({ currentTitle: 'Engineer' });
    const newProfile = createProfile({ currentTitle: 'Senior Engineer' });

    const changes = detectProfileChanges(oldProfile, newProfile);

    expect(changes.hasChanges).toBe(true);
    expect(changes.titleChanged).toBe(true);
  });

  it('should detect company change', () => {
    const oldProfile = createProfile({ currentCompany: 'OldCorp' });
    const newProfile = createProfile({ currentCompany: 'NewCorp' });

    const changes = detectProfileChanges(oldProfile, newProfile);

    expect(changes.hasChanges).toBe(true);
    expect(changes.companyChanged).toBe(true);
  });

  it('should detect location change', () => {
    const oldProfile = createProfile({ location: 'San Francisco, CA' });
    const newProfile = createProfile({ location: 'New York, NY' });

    const changes = detectProfileChanges(oldProfile, newProfile);

    expect(changes.hasChanges).toBe(true);
    expect(changes.locationChanged).toBe(true);
  });

  it('should detect new experience', () => {
    const oldProfile = createProfile({
      experience: [
        {
          title: 'Engineer',
          company: 'OldCorp',
          location: null,
          startDate: '2018',
          endDate: '2020',
          description: null,
          isCurrent: false,
        },
      ],
    });
    const newProfile = createProfile({
      experience: [
        {
          title: 'Engineer',
          company: 'OldCorp',
          location: null,
          startDate: '2018',
          endDate: '2020',
          description: null,
          isCurrent: false,
        },
        {
          title: 'Senior Engineer',
          company: 'NewCorp',
          location: null,
          startDate: '2020',
          endDate: null,
          description: null,
          isCurrent: true,
        },
      ],
    });

    const changes = detectProfileChanges(oldProfile, newProfile);

    expect(changes.hasChanges).toBe(true);
    expect(changes.newExperience).toHaveLength(1);
    expect(changes.newExperience[0].title).toBe('Senior Engineer');
    expect(changes.newExperience[0].company).toBe('NewCorp');
  });

  it('should detect new education', () => {
    const oldProfile = createProfile({
      education: [
        { school: 'MIT', degree: 'BS', field: 'CS', startYear: 2016, endYear: 2020 },
      ],
    });
    const newProfile = createProfile({
      education: [
        { school: 'MIT', degree: 'BS', field: 'CS', startYear: 2016, endYear: 2020 },
        { school: 'Stanford', degree: 'MS', field: 'CS', startYear: 2020, endYear: 2022 },
      ],
    });

    const changes = detectProfileChanges(oldProfile, newProfile);

    expect(changes.hasChanges).toBe(true);
    expect(changes.newEducation).toHaveLength(1);
    expect(changes.newEducation[0].school).toBe('Stanford');
  });

  it('should detect new skills', () => {
    const oldProfile = createProfile({
      skills: ['JavaScript', 'TypeScript'],
    });
    const newProfile = createProfile({
      skills: ['JavaScript', 'TypeScript', 'Rust', 'Go'],
    });

    const changes = detectProfileChanges(oldProfile, newProfile);

    expect(changes.hasChanges).toBe(true);
    expect(changes.newSkills).toEqual(['Rust', 'Go']);
  });

  it('should not flag removed skills', () => {
    const oldProfile = createProfile({
      skills: ['JavaScript', 'TypeScript', 'Python'],
    });
    const newProfile = createProfile({
      skills: ['JavaScript', 'TypeScript'],
    });

    const changes = detectProfileChanges(oldProfile, newProfile);

    expect(changes.hasChanges).toBe(false);
    expect(changes.newSkills).toEqual([]);
  });

  it('should detect multiple changes simultaneously', () => {
    const oldProfile = createProfile({
      currentTitle: 'Engineer',
      currentCompany: 'OldCorp',
      location: 'San Francisco',
      skills: ['JavaScript'],
    });
    const newProfile = createProfile({
      currentTitle: 'CTO',
      currentCompany: 'NewCorp',
      location: 'New York',
      skills: ['JavaScript', 'Leadership'],
    });

    const changes = detectProfileChanges(oldProfile, newProfile);

    expect(changes.hasChanges).toBe(true);
    expect(changes.titleChanged).toBe(true);
    expect(changes.companyChanged).toBe(true);
    expect(changes.locationChanged).toBe(true);
    expect(changes.newSkills).toContain('Leadership');
  });
});
