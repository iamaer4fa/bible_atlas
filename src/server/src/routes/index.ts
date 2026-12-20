import { FastifyInstance } from 'fastify';
import { bibleRoutes } from './bible.js';
import { characterRoutes } from './characters.js';
import { relationshipRoutes } from './relationships.js';
import { genealogyRoutes } from './genealogy.js';
import { eventRoutes } from './events.js';
import { authRoutes } from './auth.js';
import { adminRoutes } from './admin.js';
import { studyRoutes } from './study.js';
import { passageMappingRoutes } from './passage-mappings.js';
import { accountRoutes } from './account.js';

export default async function routes(fastify: FastifyInstance) {
  // Register all route modules
  await fastify.register(authRoutes);
  await fastify.register(adminRoutes);
  await fastify.register(studyRoutes);
  await fastify.register(passageMappingRoutes);
  await fastify.register(accountRoutes);
  await fastify.register(bibleRoutes);
  await fastify.register(characterRoutes);
  await fastify.register(relationshipRoutes);
  await fastify.register(genealogyRoutes);
  await fastify.register(eventRoutes);
}