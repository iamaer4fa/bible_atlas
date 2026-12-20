import { fromNodeHeaders } from 'better-auth/node';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { auth } from './auth.js';
import { canAccessRole, isUserRole, type UserRole } from './role-policy.js';

export { canAccessRole, isUserRole, userRoles } from './role-policy.js';
export type { UserRole } from './role-policy.js';

export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export function requireAuthenticatedUser(allowedRoles?: readonly UserRole[]) {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    const result = await auth.api.getSession({
      headers: fromNodeHeaders(request.headers),
    });

    if (!result) {
      return reply.code(401).send({ error: 'Authentication required' });
    }

    if (!result.user.isActive) {
      return reply.code(403).send({ error: 'Account is inactive' });
    }

    if (!isUserRole(result.user.role)) {
      return reply.code(403).send({ error: 'Access denied' });
    }

    if (allowedRoles && !canAccessRole(result.user.role, allowedRoles)) {
      return reply.code(403).send({ error: 'Access denied' });
    }

    request.authUser = {
      id: result.user.id,
      name: result.user.name,
      email: result.user.email,
      role: result.user.role,
    };
  };
}
