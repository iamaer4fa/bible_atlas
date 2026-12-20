import type { AuthenticatedUser } from '../lib/authorization.js';

declare module 'fastify' {
  interface FastifyRequest {
    authUser: AuthenticatedUser | null;
  }
}
