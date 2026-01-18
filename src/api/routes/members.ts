/**
 * Member API routes
 */

import type { FastifyInstance } from 'fastify';
import { MemberRepository } from '../../domain/member/repository.js';
import { TrackingRepository } from '../../domain/tracking/repository.js';

export function registerMemberRoutes(fastify: FastifyInstance): void {
  // List all members
  fastify.get('/api/members', async (request, reply) => {
    const memberRepo = new MemberRepository(fastify.db);
    const members = await memberRepo.findAll();
    return { members };
  });

  // Get member by ID
  fastify.get<{ Params: { id: string } }>('/api/members/:id', async (request, reply) => {
    const memberRepo = new MemberRepository(fastify.db);
    const member = await memberRepo.findById(request.params.id);

    if (!member) {
      return reply.status(404).send({ error: 'Member not found' });
    }

    // Get referral criteria
    const criteria = await memberRepo.getReferralCriteria(member.id);

    // Get trigger definitions
    const triggers = await memberRepo.getTriggerDefinitions(member.id);

    return {
      member,
      referralCriteria: criteria,
      triggerDefinitions: triggers,
    };
  });

  // Get member's referrals
  fastify.get<{ Params: { id: string } }>('/api/members/:id/referrals', async (request, reply) => {
    const trackingRepo = new TrackingRepository(fastify.db);
    const referrals = await trackingRepo.findByMember(request.params.id);
    return { referrals };
  });

  // Get member's stats
  fastify.get<{ Params: { id: string } }>('/api/members/:id/stats', async (request, reply) => {
    const trackingRepo = new TrackingRepository(fastify.db);
    const stats = await trackingRepo.getMemberStats(request.params.id);
    return { stats };
  });

  // Create member
  fastify.post<{
    Body: {
      name: string;
      businessName: string;
      profession: string;
      industry?: string;
      email?: string;
      phone?: string;
    };
  }>('/api/members', async (request, reply) => {
    const memberRepo = new MemberRepository(fastify.db);
    const member = await memberRepo.create(request.body);
    return reply.status(201).send({ member });
  });

  // Update member
  fastify.put<{
    Params: { id: string };
    Body: {
      name?: string;
      businessName?: string;
      profession?: string;
      industry?: string;
      email?: string;
      phone?: string;
    };
  }>('/api/members/:id', async (request, reply) => {
    const memberRepo = new MemberRepository(fastify.db);
    const member = await memberRepo.update(request.params.id, request.body);

    if (!member) {
      return reply.status(404).send({ error: 'Member not found' });
    }

    return { member };
  });
}
