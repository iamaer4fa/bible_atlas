import { fromNodeHeaders } from 'better-auth/node';
import { auth } from './auth.js';
import { canAccessRole, isUserRole } from './role-policy.js';
export { canAccessRole, isUserRole, userRoles } from './role-policy.js';
export function requireAuthenticatedUser(allowedRoles) {
    return async (request, reply) => {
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
//# sourceMappingURL=authorization.js.map