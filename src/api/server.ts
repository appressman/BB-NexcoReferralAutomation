/**
 * API server
 */

import Fastify, { type FastifyInstance } from 'fastify';
import cors from '@fastify/cors';
import { createDatabase, type DrizzleDB } from '../db/connection.js';
import { runMigrations } from '../db/migrate.js';
import { registerMemberRoutes } from './routes/members.js';
import { registerContactRoutes } from './routes/contacts.js';
import { registerReferralRoutes } from './routes/referrals.js';

export interface ServerOptions {
  db?: DrizzleDB;
  logger?: boolean;
}

/**
 * Create and configure Fastify server
 */
export async function createServer(options?: ServerOptions): Promise<FastifyInstance> {
  const fastify = Fastify({
    logger: options?.logger ?? false,
  });

  // Register CORS
  await fastify.register(cors, {
    origin: true,
  });

  // Initialize database
  const db = options?.db ?? createDatabase();
  runMigrations(db);

  // Decorate with db instance
  fastify.decorate('db', db);

  // Register routes
  registerMemberRoutes(fastify);
  registerContactRoutes(fastify);
  registerReferralRoutes(fastify);

  // Health check
  fastify.get('/health', async () => {
    return { status: 'ok', timestamp: Date.now() };
  });

  // Error handler
  fastify.setErrorHandler((error, request, reply) => {
    fastify.log.error(error);
    reply.status(error.statusCode ?? 500).send({
      error: error.message,
      statusCode: error.statusCode ?? 500,
    });
  });

  return fastify;
}

// Extend Fastify types
declare module 'fastify' {
  interface FastifyInstance {
    db: DrizzleDB;
  }
}
