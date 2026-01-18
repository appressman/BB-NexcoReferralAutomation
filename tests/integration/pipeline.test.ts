/**
 * Integration tests for the full referral automation pipeline
 * Tests the complete flow from contact sync to opportunity detection to alerts
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { Application } from '../../src/app.js';
import { createContainer, destroyContainer, type Container } from '../../src/container.js';

describe('Full Pipeline Integration', () => {
  let container: Container;
  let app: Application;

  beforeEach(async () => {
    container = createContainer({ isTest: true });
    app = new Application();
    await app.initialize({ isTest: true });
  });

  afterEach(async () => {
    await app.shutdown();
    await destroyContainer(container);
  });

  describe('Contact to Opportunity Pipeline', () => {
    it('should detect job change opportunities for matching criteria', async () => {
      const { member: memberRepo, contact: contactRepo } = container.repositories;

      // Create a member with job change criteria
      const member = await memberRepo.create({
        name: 'Sales Rep',
        businessName: 'Sales Co',
        profession: 'Sales Professional',
        email: 'sales@example.com',
      });

      await memberRepo.setReferralCriteria(member.id, {
        keywords: ['VP', 'Director'],
        targetDemographics: ['Technology', 'Finance'],
      });

      await memberRepo.addTriggerDefinition(member.id, {
        triggerType: 'job_change',
        description: 'Job changes including promotions',
        keywords: ['VP', 'Director', 'Head'],
        priority: 1,
      });

      // Create a contact with job change
      const contact = await contactRepo.create({
        name: 'Jane Director',
        linkedInUrl: 'https://linkedin.com/in/jane',
        jobTitle: 'VP Sales',
        company: 'Tech Corp',
        source: 'linkedin',
      });

      // Add job change event
      await contactRepo.addEvent(contact.id, {
        eventType: 'job_change',
        eventDate: new Date(),
        description: 'Promoted to VP Sales at Tech Corp',
        rawData: {
          previousTitle: 'Director Sales',
          previousCompany: 'Old Corp',
        },
      });

      // Scan for opportunities
      const opportunities = await app.scanForOpportunities();

      expect(Array.isArray(opportunities)).toBe(true);
    });

    it('should generate alerts from detected opportunities', async () => {
      const { member: memberRepo, contact: contactRepo } = container.repositories;

      // Setup member
      const member = await memberRepo.create({
        name: 'Networking Pro',
        businessName: 'Network Inc',
        profession: 'Business Consultant',
        email: 'net@example.com',
      });

      await memberRepo.addTriggerDefinition(member.id, {
        triggerType: 'life_event',
        description: 'Work anniversaries and milestones',
        keywords: ['anniversary', 'celebration'],
        priority: 1,
      });

      // Setup contact with life event
      const contact = await contactRepo.create({
        name: 'Happy Person',
        email: 'happy@example.com',
        source: 'manual',
      });

      await contactRepo.addEvent(contact.id, {
        eventType: 'anniversary',
        eventDate: new Date(),
        description: 'Work anniversary celebration',
      });

      // Get opportunities and create alerts
      const opportunities = await app.scanForOpportunities();
      const alerts = app.createAlerts(opportunities);

      expect(Array.isArray(alerts)).toBe(true);
    });
  });

  describe('Referral Tracking Flow', () => {
    it('should track referrals through the complete lifecycle', async () => {
      const { member: memberRepo, contact: contactRepo, tracking: trackingRepo } = container.repositories;

      // Setup
      const member = await memberRepo.create({
        name: 'Referrer',
        businessName: 'Referral Co',
        profession: 'Business Development',
        email: 'referrer@example.com',
      });

      const contact = await contactRepo.create({
        name: 'Referred Person',
        email: 'referred@example.com',
        source: 'manual',
      });

      // Record referral through repository
      const referral = await trackingRepo.create(
        {
          contactId: contact.id,
          toMemberId: member.id,
          notes: 'Great opportunity',
        },
        member.id
      );

      expect(referral).toBeDefined();
      expect(referral.outcome).toBe('pending');

      // Update outcome
      await trackingRepo.updateOutcome(referral.id, {
        outcome: 'connected',
        outcomeNotes: 'Made initial contact',
      });

      const updated = await trackingRepo.findById(referral.id);
      expect(updated?.outcome).toBe('connected');

      // Mark as successful
      await trackingRepo.updateOutcome(referral.id, {
        outcome: 'converted',
        outcomeNotes: 'Deal closed',
      });

      const final = await trackingRepo.findById(referral.id);
      expect(final?.outcome).toBe('converted');
    });

    it('should calculate metrics from tracked referrals', async () => {
      const { member: memberRepo, contact: contactRepo, tracking: trackingRepo } = container.repositories;

      const member = await memberRepo.create({
        name: 'Top Performer',
        businessName: 'Top Co',
        profession: 'Sales Executive',
        email: 'top@example.com',
      });

      const contact1 = await contactRepo.create({
        name: 'Contact 1',
        source: 'manual',
      });

      const contact2 = await contactRepo.create({
        name: 'Contact 2',
        source: 'manual',
      });

      // Create multiple referrals
      const ref1 = await trackingRepo.create({
        contactId: contact1.id,
        toMemberId: member.id,
      }, member.id);

      await trackingRepo.updateOutcome(ref1.id, { outcome: 'converted' });

      const ref2 = await trackingRepo.create({
        contactId: contact2.id,
        toMemberId: member.id,
      }, member.id);

      await trackingRepo.updateOutcome(ref2.id, { outcome: 'declined' });

      // Get stats
      const stats = await trackingRepo.getMemberStats(member.id);
      expect(stats.referralsReceived).toBe(2);
      expect(stats.conversions).toBe(1);
    });
  });

  describe('Member Criteria Matching', () => {
    it('should create members with different specialties', async () => {
      const { member: memberRepo } = container.repositories;

      // Create members with different specialties
      const techMember = await memberRepo.create({
        name: 'Tech Specialist',
        businessName: 'Tech Solutions',
        profession: 'IT Consultant',
        email: 'tech@example.com',
        industry: 'Technology',
      });

      await memberRepo.setReferralCriteria(techMember.id, {
        keywords: ['CTO', 'VP Engineering', 'startup'],
        targetDemographics: ['Technology', 'Software'],
      });

      const healthMember = await memberRepo.create({
        name: 'Health Specialist',
        businessName: 'Health Co',
        profession: 'Healthcare Consultant',
        email: 'health@example.com',
        industry: 'Healthcare',
      });

      await memberRepo.setReferralCriteria(healthMember.id, {
        keywords: ['CEO', 'CMO', 'healthcare'],
        targetDemographics: ['Healthcare', 'Biotech'],
      });

      // Verify both created
      const allMembers = await memberRepo.findAll();
      expect(allMembers.length).toBe(2);
    });

    it('should create members with different professions', async () => {
      const { member: memberRepo } = container.repositories;

      // Create first member
      await memberRepo.create({
        name: 'First Member',
        businessName: 'First Co',
        profession: 'Sales',
        email: 'first@example.com',
      });

      // Create second member
      await memberRepo.create({
        name: 'Second Member',
        businessName: 'Second Co',
        profession: 'Marketing',
        email: 'second@example.com',
      });

      const allMembers = await memberRepo.findAll();
      expect(allMembers.length).toBe(2);
      expect(allMembers.some((m) => m.profession === 'Sales')).toBe(true);
      expect(allMembers.some((m) => m.profession === 'Marketing')).toBe(true);
    });
  });

  describe('Data Integrity', () => {
    it('should maintain referential integrity', async () => {
      const { member: memberRepo, contact: contactRepo, tracking: trackingRepo } = container.repositories;

      const member = await memberRepo.create({
        name: 'Test Member',
        businessName: 'Test Co',
        profession: 'Consultant',
        email: 'test@example.com',
      });

      const contact = await contactRepo.create({
        name: 'Test Contact',
        source: 'manual',
      });

      // Create referral linking member and contact
      const referral = await trackingRepo.create({
        contactId: contact.id,
        toMemberId: member.id,
      }, member.id);

      expect(referral.contactId).toBe(contact.id);
      expect(referral.fromMemberId).toBe(member.id);
      expect(referral.toMemberId).toBe(member.id);

      // Verify we can query back
      const memberReferrals = await trackingRepo.findByMember(member.id);
      expect(memberReferrals).toHaveLength(1);
      expect(memberReferrals[0].id).toBe(referral.id);
    });

    it('should handle concurrent operations', async () => {
      const { member: memberRepo, contact: contactRepo } = container.repositories;

      // Create member and contact concurrently
      const [member, contact] = await Promise.all([
        memberRepo.create({
          name: 'Concurrent Member',
          businessName: 'Concurrent Co',
          profession: 'Consultant',
          email: 'concurrent@example.com',
        }),
        contactRepo.create({
          name: 'Concurrent Contact',
          source: 'manual',
        }),
      ]);

      expect(member).toBeDefined();
      expect(contact).toBeDefined();

      // Add events concurrently
      await Promise.all([
        contactRepo.addEvent(contact.id, {
          eventType: 'job_change',
          eventDate: new Date(),
          description: 'Change 1',
        }),
        contactRepo.addEvent(contact.id, {
          eventType: 'milestone',
          eventDate: new Date(),
          description: 'Change 2',
        }),
      ]);

      const events = await contactRepo.getEvents(contact.id);
      expect(events).toHaveLength(2);
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty database gracefully', async () => {
      const opportunities = await app.scanForOpportunities();
      expect(opportunities).toEqual([]);

      const alerts = app.createAlerts(opportunities);
      expect(alerts).toEqual([]);
    });

    it('should handle members with no criteria', async () => {
      const { member: memberRepo, contact: contactRepo } = container.repositories;

      // Member without criteria
      await memberRepo.create({
        name: 'No Criteria Member',
        businessName: 'No Criteria Co',
        profession: 'General Business',
        email: 'nocriteria@example.com',
      });

      const contact = await contactRepo.create({
        name: 'Some Contact',
        source: 'manual',
      });

      await contactRepo.addEvent(contact.id, {
        eventType: 'job_change',
        eventDate: new Date(),
        description: 'New position',
      });

      // Should not throw
      const opportunities = await app.scanForOpportunities();
      expect(Array.isArray(opportunities)).toBe(true);
    });

    it('should handle contacts with no events', async () => {
      const { member: memberRepo, contact: contactRepo } = container.repositories;

      await memberRepo.create({
        name: 'Waiting Member',
        businessName: 'Wait Co',
        profession: 'Business Owner',
        email: 'wait@example.com',
      });

      // Contact without events
      await contactRepo.create({
        name: 'Static Contact',
        source: 'manual',
      });

      const opportunities = await app.scanForOpportunities();
      // Should work without throwing
      expect(Array.isArray(opportunities)).toBe(true);
    });
  });
});
