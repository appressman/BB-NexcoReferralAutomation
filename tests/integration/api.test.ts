/**
 * Integration tests for API server
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createServer } from '../../src/api/server.js';
import { createContainer, destroyContainer, type Container } from '../../src/container.js';
import type { FastifyInstance } from 'fastify';

describe('API Server Integration', () => {
  let container: Container;
  let server: FastifyInstance;

  beforeEach(async () => {
    container = createContainer({ isTest: true });
    server = await createServer({ db: container.db });
  });

  afterEach(async () => {
    await server.close();
    await destroyContainer(container);
  });

  describe('Health Check', () => {
    it('should return healthy status', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/health',
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.payload);
      expect(body.status).toBe('ok');
    });
  });

  describe('Members API', () => {
    it('should list members', async () => {
      const { member: memberRepo } = container.repositories;

      await memberRepo.create({
        name: 'API Test Member',
        businessName: 'API Co',
        profession: 'Developer',
        email: 'api@example.com',
      });

      const response = await server.inject({
        method: 'GET',
        url: '/api/members',
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.payload);
      expect(body.members).toBeDefined();
      expect(Array.isArray(body.members)).toBe(true);
      expect(body.members.length).toBeGreaterThan(0);
      expect(body.members[0].name).toBe('API Test Member');
    });

    it('should get member by ID', async () => {
      const { member: memberRepo } = container.repositories;

      const member = await memberRepo.create({
        name: 'Get Test Member',
        businessName: 'Get Co',
        profession: 'Consultant',
        email: 'get@example.com',
      });

      const response = await server.inject({
        method: 'GET',
        url: `/api/members/${member.id}`,
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.payload);
      expect(body.member).toBeDefined();
      expect(body.member.id).toBe(member.id);
      expect(body.member.name).toBe('Get Test Member');
    });

    it('should return 404 for non-existent member', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/api/members/non-existent-id',
      });

      expect(response.statusCode).toBe(404);
    });
  });

  describe('Contacts API', () => {
    it('should list contacts', async () => {
      const { contact: contactRepo } = container.repositories;

      await contactRepo.create({
        name: 'API Contact',
        email: 'contact@example.com',
        source: 'manual',
      });

      const response = await server.inject({
        method: 'GET',
        url: '/api/contacts',
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.payload);
      expect(body.contacts).toBeDefined();
      expect(Array.isArray(body.contacts)).toBe(true);
      expect(body.contacts.length).toBeGreaterThan(0);
    });

    it('should get contact by ID', async () => {
      const { contact: contactRepo } = container.repositories;

      const contact = await contactRepo.create({
        name: 'Specific Contact',
        email: 'specific@example.com',
        source: 'linkedin',
      });

      const response = await server.inject({
        method: 'GET',
        url: `/api/contacts/${contact.id}`,
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.payload);
      expect(body.contact).toBeDefined();
      expect(body.contact.id).toBe(contact.id);
      expect(body.contact.name).toBe('Specific Contact');
    });

    it('should get contact events', async () => {
      const { contact: contactRepo } = container.repositories;

      const contact = await contactRepo.create({
        name: 'Event Contact',
        source: 'manual',
      });

      await contactRepo.addEvent(contact.id, {
        eventType: 'job_change',
        eventDate: new Date(),
        description: 'New Job',
      });

      const response = await server.inject({
        method: 'GET',
        url: `/api/contacts/${contact.id}/events`,
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.payload);
      expect(body.events).toBeDefined();
      expect(Array.isArray(body.events)).toBe(true);
      expect(body.events.length).toBe(1);
      expect(body.events[0].eventType).toBe('job_change');
    });
  });

  describe('Referrals API', () => {
    it('should list referrals', async () => {
      const { member: memberRepo, contact: contactRepo, tracking: trackingRepo } = container.repositories;

      const member = await memberRepo.create({
        name: 'Referral Member',
        businessName: 'Ref Co',
        profession: 'Networker',
        email: 'ref@example.com',
      });

      const contact = await contactRepo.create({
        name: 'Referral Contact',
        source: 'manual',
      });

      await trackingRepo.create({
        contactId: contact.id,
        toMemberId: member.id,
      }, member.id);

      const response = await server.inject({
        method: 'GET',
        url: '/api/referrals',
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.payload);
      expect(body.referrals).toBeDefined();
      expect(Array.isArray(body.referrals)).toBe(true);
      expect(body.referrals.length).toBeGreaterThan(0);
    });

    it('should get referral by ID', async () => {
      const { member: memberRepo, contact: contactRepo, tracking: trackingRepo } = container.repositories;

      const member = await memberRepo.create({
        name: 'Get Referral Member',
        businessName: 'GetRef Co',
        profession: 'Business Owner',
        email: 'getref@example.com',
      });

      const contact = await contactRepo.create({
        name: 'Get Referral Contact',
        source: 'manual',
      });

      const referral = await trackingRepo.create({
        contactId: contact.id,
        toMemberId: member.id,
      }, member.id);

      const response = await server.inject({
        method: 'GET',
        url: `/api/referrals/${referral.id}`,
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.payload);
      expect(body.referral).toBeDefined();
      expect(body.referral.id).toBe(referral.id);
      expect(body.referral.outcome).toBe('pending');
    });

    it('should filter referrals by outcome', async () => {
      const { member: memberRepo, contact: contactRepo, tracking: trackingRepo } = container.repositories;

      const member = await memberRepo.create({
        name: 'Filter Member',
        businessName: 'Filter Co',
        profession: 'Sales Rep',
        email: 'filter@example.com',
      });

      const contact1 = await contactRepo.create({
        name: 'Filter Contact 1',
        source: 'manual',
      });

      const contact2 = await contactRepo.create({
        name: 'Filter Contact 2',
        source: 'manual',
      });

      const ref1 = await trackingRepo.create({
        contactId: contact1.id,
        toMemberId: member.id,
      }, member.id);

      const ref2 = await trackingRepo.create({
        contactId: contact2.id,
        toMemberId: member.id,
      }, member.id);

      await trackingRepo.updateOutcome(ref2.id, { outcome: 'converted' });

      const response = await server.inject({
        method: 'GET',
        url: '/api/referrals?outcome=converted',
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.payload);
      expect(body.referrals).toBeDefined();
      expect(body.referrals.every((r: { outcome: string }) => r.outcome === 'converted')).toBe(true);
    });

    it('should filter referrals by member', async () => {
      const { member: memberRepo, contact: contactRepo, tracking: trackingRepo } = container.repositories;

      const member1 = await memberRepo.create({
        name: 'Member 1',
        businessName: 'M1 Co',
        profession: 'Consultant',
        email: 'm1@example.com',
      });

      const member2 = await memberRepo.create({
        name: 'Member 2',
        businessName: 'M2 Co',
        profession: 'Advisor',
        email: 'm2@example.com',
      });

      const contact = await contactRepo.create({
        name: 'Shared Contact',
        source: 'manual',
      });

      await trackingRepo.create({
        contactId: contact.id,
        toMemberId: member1.id,
      }, member1.id);

      await trackingRepo.create({
        contactId: contact.id,
        toMemberId: member2.id,
      }, member2.id);

      const response = await server.inject({
        method: 'GET',
        url: `/api/referrals?toMemberId=${member1.id}`,
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.payload);
      expect(body.referrals).toBeDefined();
      expect(body.referrals.every((r: { toMemberId: string }) => r.toMemberId === member1.id)).toBe(true);
    });
  });

  describe('Error Handling', () => {
    it('should return 404 for unknown routes', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/api/unknown',
      });

      expect(response.statusCode).toBe(404);
    });

    it('should handle invalid JSON gracefully', async () => {
      const response = await server.inject({
        method: 'POST',
        url: '/api/members',
        payload: 'not valid json',
        headers: {
          'content-type': 'application/json',
        },
      });

      expect(response.statusCode).toBeGreaterThanOrEqual(400);
    });
  });

  describe('CORS Support', () => {
    it('should include CORS headers', async () => {
      const response = await server.inject({
        method: 'OPTIONS',
        url: '/api/members',
        headers: {
          origin: 'http://localhost:3000',
        },
      });

      expect(response.headers['access-control-allow-origin']).toBeDefined();
    });
  });
});
