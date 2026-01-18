/**
 * Contact API routes
 */

import type { FastifyInstance } from 'fastify';
import { ContactRepository } from '../../domain/contact/repository.js';

export function registerContactRoutes(fastify: FastifyInstance): void {
  // List/search contacts
  fastify.get<{
    Querystring: { query?: string; limit?: string; offset?: string };
  }>('/api/contacts', async (request) => {
    const contactRepo = new ContactRepository(fastify.db);
    const { query, limit, offset } = request.query;

    let contacts;
    if (query) {
      contacts = await contactRepo.search({
        query,
        limit: limit ? parseInt(limit, 10) : undefined,
        offset: offset ? parseInt(offset, 10) : undefined,
      });
    } else {
      contacts = await contactRepo.findAll({
        limit: limit ? parseInt(limit, 10) : 50,
        offset: offset ? parseInt(offset, 10) : undefined,
      });
    }

    return { contacts, count: contacts.length };
  });

  // Get contact by ID
  fastify.get<{ Params: { id: string } }>('/api/contacts/:id', async (request, reply) => {
    const contactRepo = new ContactRepository(fastify.db);
    const contact = await contactRepo.findById(request.params.id);

    if (!contact) {
      return reply.status(404).send({ error: 'Contact not found' });
    }

    return { contact };
  });

  // Get contact events
  fastify.get<{ Params: { id: string } }>('/api/contacts/:id/events', async (request, reply) => {
    const contactRepo = new ContactRepository(fastify.db);
    const contact = await contactRepo.findById(request.params.id);

    if (!contact) {
      return reply.status(404).send({ error: 'Contact not found' });
    }

    const events = await contactRepo.getEvents(request.params.id);
    return { events };
  });

  // Create contact
  fastify.post<{
    Body: {
      name: string;
      firstName?: string;
      lastName?: string;
      email?: string;
      phone?: string;
      company?: string;
      jobTitle?: string;
      linkedInId?: string;
      linkedInUrl?: string;
      location?: string;
      source: string;
      sourceId?: string;
    };
  }>('/api/contacts', async (request, reply) => {
    const contactRepo = new ContactRepository(fastify.db);

    const contact = await contactRepo.create({
      name: request.body.name,
      firstName: request.body.firstName ?? null,
      lastName: request.body.lastName ?? null,
      email: request.body.email ?? null,
      phone: request.body.phone ?? null,
      company: request.body.company ?? null,
      jobTitle: request.body.jobTitle ?? null,
      linkedInId: request.body.linkedInId ?? null,
      linkedInUrl: request.body.linkedInUrl ?? null,
      estimatedBirthYear: null,
      location: request.body.location ?? null,
      source: request.body.source,
      sourceId: request.body.sourceId ?? null,
      metadata: {},
      lastInteractionAt: null,
    });

    return reply.status(201).send({ contact });
  });

  // Update contact
  fastify.put<{
    Params: { id: string };
    Body: {
      name?: string;
      firstName?: string;
      lastName?: string;
      email?: string;
      phone?: string;
      company?: string;
      jobTitle?: string;
      linkedInUrl?: string;
      location?: string;
    };
  }>('/api/contacts/:id', async (request, reply) => {
    const contactRepo = new ContactRepository(fastify.db);
    const contact = await contactRepo.update(request.params.id, request.body);

    if (!contact) {
      return reply.status(404).send({ error: 'Contact not found' });
    }

    return { contact };
  });

  // Delete contact
  fastify.delete<{ Params: { id: string } }>('/api/contacts/:id', async (request, reply) => {
    const contactRepo = new ContactRepository(fastify.db);
    const deleted = await contactRepo.delete(request.params.id);

    if (!deleted) {
      return reply.status(404).send({ error: 'Contact not found' });
    }

    return { success: true };
  });
}
