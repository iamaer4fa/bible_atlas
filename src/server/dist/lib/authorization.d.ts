import type { FastifyReply, FastifyRequest } from 'fastify';
import { type UserRole } from './role-policy.js';
export { canAccessRole, isUserRole, userRoles } from './role-policy.js';
export type { UserRole } from './role-policy.js';
export interface AuthenticatedUser {
    id: string;
    name: string;
    email: string;
    role: UserRole;
}
export declare function requireAuthenticatedUser(allowedRoles?: readonly UserRole[]): (request: FastifyRequest, reply: FastifyReply) => Promise<undefined>;
//# sourceMappingURL=authorization.d.ts.map