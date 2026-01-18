/**
 * Referral API routes
 */

import type { FastifyInstance } from 'fastify';
import { TrackingRepository } from '../../domain/tracking/repository.js';
import type { ReferralOutcome } from '../../domain/tracking/types.js';

export function registerReferralRoutes(fastify: FastifyInstance): void {
  // List referrals
  fastify.get<{
    Querystring: {
      toMemberId?: string;
      fromMemberId?: string;
      contactId?: string;
      outcome?: string;
      pending?: string;
      limit?: string;
    };
  }>('/api/referrals', async (request) => {
    const trackingRepo = new TrackingRepository(fastify.db);
    const { toMemberId, fromMemberId, contactId, outcome, pending, limit } = request.query;

    const referrals = await trackingRepo.list({
      toMemberId,
      fromMemberId,
      contactId,
      outcome: outcome as ReferralOutcome | undefined,
      pendingOnly: pending === 'true',
      limit: limit ? parseInt(limit, 10) : undefined,
    });

    return { referrals, count: referrals.length };
  });

  // Get referral by ID
  fastify.get<{ Params: { id: string } }>('/api/referrals/:id', async (request, reply) => {
    const trackingRepo = new TrackingRepository(fastify.db);
    const referral = await trackingRepo.findById(request.params.id);

    if (!referral) {
      return reply.status(404).send({ error: 'Referral not found' });
    }

    return { referral };
  });

  // Create referral
  fastify.post<{
    Body: {
      fromMemberId: string;
      toMemberId: string;
      contactId: string;
      opportunityId?: string;
      notes?: string;
      followUpDate?: number;
    };
  }>('/api/referrals', async (request, reply) => {
    const trackingRepo = new TrackingRepository(fastify.db);

    const referral = await trackingRepo.create(
      {
        toMemberId: request.body.toMemberId,
        contactId: request.body.contactId,
        opportunityId: request.body.opportunityId,
        notes: request.body.notes,
        followUpDate: request.body.followUpDate,
      },
      request.body.fromMemberId
    );

    return reply.status(201).send({ referral });
  });

  // Update referral outcome
  fastify.put<{
    Params: { id: string };
    Body: {
      outcome: ReferralOutcome;
      outcomeNotes?: string;
    };
  }>('/api/referrals/:id/outcome', async (request, reply) => {
    const trackingRepo = new TrackingRepository(fastify.db);

    const referral = await trackingRepo.updateOutcome(request.params.id, {
      outcome: request.body.outcome,
      outcomeNotes: request.body.outcomeNotes,
    });

    if (!referral) {
      return reply.status(404).send({ error: 'Referral not found' });
    }

    return { referral };
  });

  // Set follow-up date
  fastify.put<{
    Params: { id: string };
    Body: { followUpDate: number | null };
  }>('/api/referrals/:id/follow-up', async (request, reply) => {
    const trackingRepo = new TrackingRepository(fastify.db);

    const referral = await trackingRepo.setFollowUpDate(
      request.params.id,
      request.body.followUpDate
    );

    if (!referral) {
      return reply.status(404).send({ error: 'Referral not found' });
    }

    return { referral };
  });

  // Get pending follow-ups
  fastify.get<{
    Querystring: { memberId?: string };
  }>('/api/referrals/pending-follow-ups', async (request) => {
    const trackingRepo = new TrackingRepository(fastify.db);
    const referrals = await trackingRepo.getPendingFollowUps(request.query.memberId);
    return { referrals, count: referrals.length };
  });

  // Delete referral
  fastify.delete<{ Params: { id: string } }>('/api/referrals/:id', async (request, reply) => {
    const trackingRepo = new TrackingRepository(fastify.db);
    const deleted = await trackingRepo.delete(request.params.id);

    if (!deleted) {
      return reply.status(404).send({ error: 'Referral not found' });
    }

    return { success: true };
  });
}
