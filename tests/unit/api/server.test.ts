import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createServer } from '../../../src/api/server.js';
import { createTestDatabase, type DrizzleDB } from '../../../src/db/connection.js';
import { runMigrations } from '../../../src/db/migrate.js';
import { MemberRepository } from '../../../src/domain/member/repository.js';
import { ContactRepository } from '../../../src/domain/contact/repository.js';
import { TrackingRepository } from '../../../src/domain/tracking/repository.js';
import type { FastifyInstance } from 'fastify';
import Database from 'better-sqlite3';

describe('API Server', () => {
  let db: DrizzleDB;
  let server: FastifyInstance;
  let memberRepo: MemberRepository;
  let contactRepo: ContactRepository;
  let trackingRepo: TrackingRepository;
  let member1Id: string;
  let member2Id: string;
  let contactId: string;

  beforeEach(async () => {
    db = createTestDatabase();
    runMigrations(db);
    server = await createServer({ db, logger: false });
    memberRepo = new MemberRepository(db);
    contactRepo = new ContactRepository(db);
    trackingRepo = new TrackingRepository(db);

    // Create test data
    const member1 = await memberRepo.create({
      name: 'John Smith',
      businessName: 'Smith Co',
      profession: 'Consultant',
    });
    member1Id = member1.id;

    const member2 = await memberRepo.create({
      name: 'Sarah Johnson',
      businessName: 'Johnson Insurance',
      profession: 'Insurance Broker',
    });
    member2Id = member2.id;

    const contact = await contactRepo.create({
      name: 'Bob Wilson',
      firstName: 'Bob',
      lastName: 'Wilson',
      email: 'bob@example.com',
      phone: null,
      company: 'Wilson Corp',
      jobTitle: 'CEO',
      linkedInId: null,
      linkedInUrl: null,
      estimatedBirthYear: null,
      location: 'Boston',
      source: 'manual',
      sourceId: null,
      metadata: {},
      lastInteractionAt: null,
    });
    contactId = contact.id;
  });

  afterEach(async () => {
    await server.close();
    const sqliteDb = (db as unknown as { $client: Database.Database }).$client;
    if (sqliteDb && typeof sqliteDb.close === 'function') {
      sqliteDb.close();
    }
  });

  describe('Health check', () => {
    it('should return health status', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/health',
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.status).toBe('ok');
      expect(body.timestamp).toBeGreaterThan(0);
    });
  });

  describe('Members API', () => {
    it('GET /api/members should list all members', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/api/members',
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.members).toHaveLength(2);
    });

    it('GET /api/members/:id should get member by ID', async () => {
      const response = await server.inject({
        method: 'GET',
        url: `/api/members/${member1Id}`,
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.member.name).toBe('John Smith');
    });

    it('GET /api/members/:id should return 404 for non-existent', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/api/members/non-existent',
      });

      expect(response.statusCode).toBe(404);
    });

    it('POST /api/members should create member', async () => {
      const response = await server.inject({
        method: 'POST',
        url: '/api/members',
        payload: {
          name: 'New Member',
          businessName: 'New Business',
          profession: 'Developer',
        },
      });

      expect(response.statusCode).toBe(201);
      const body = JSON.parse(response.body);
      expect(body.member.name).toBe('New Member');
    });
  });

  describe('Contacts API', () => {
    it('GET /api/contacts should list contacts', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/api/contacts',
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.contacts).toHaveLength(1);
    });

    it('GET /api/contacts should search contacts', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/api/contacts?query=Bob',
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.contacts).toHaveLength(1);
      expect(body.contacts[0].name).toBe('Bob Wilson');
    });

    it('GET /api/contacts/:id should get contact by ID', async () => {
      const response = await server.inject({
        method: 'GET',
        url: `/api/contacts/${contactId}`,
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.contact.name).toBe('Bob Wilson');
    });

    it('POST /api/contacts should create contact', async () => {
      const response = await server.inject({
        method: 'POST',
        url: '/api/contacts',
        payload: {
          name: 'New Contact',
          email: 'new@example.com',
          source: 'api',
        },
      });

      expect(response.statusCode).toBe(201);
      const body = JSON.parse(response.body);
      expect(body.contact.name).toBe('New Contact');
    });
  });

  describe('Referrals API', () => {
    let referralId: string;

    beforeEach(async () => {
      const referral = await trackingRepo.create(
        { toMemberId: member1Id, contactId },
        member2Id
      );
      referralId = referral.id;
    });

    it('GET /api/referrals should list referrals', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/api/referrals',
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.referrals).toHaveLength(1);
    });

    it('GET /api/referrals/:id should get referral by ID', async () => {
      const response = await server.inject({
        method: 'GET',
        url: `/api/referrals/${referralId}`,
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.referral.id).toBe(referralId);
    });

    it('POST /api/referrals should create referral', async () => {
      const response = await server.inject({
        method: 'POST',
        url: '/api/referrals',
        payload: {
          fromMemberId: member1Id,
          toMemberId: member2Id,
          contactId,
        },
      });

      expect(response.statusCode).toBe(201);
      const body = JSON.parse(response.body);
      expect(body.referral.outcome).toBe('pending');
    });

    it('PUT /api/referrals/:id/outcome should update outcome', async () => {
      const response = await server.inject({
        method: 'PUT',
        url: `/api/referrals/${referralId}/outcome`,
        payload: {
          outcome: 'converted',
          outcomeNotes: 'Deal closed',
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.referral.outcome).toBe('converted');
    });

    it('DELETE /api/referrals/:id should delete referral', async () => {
      const response = await server.inject({
        method: 'DELETE',
        url: `/api/referrals/${referralId}`,
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
    });
  });
});
