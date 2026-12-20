import { fromNodeHeaders } from 'better-auth/node';
import { auth } from '../lib/auth.js';
import { isAuthenticationEmailConfigured } from '../lib/auth-email.js';
export async function authRoutes(fastify) {
    fastify.get('/auth/me', async (request, reply) => {
        const result = await auth.api.getSession({
            headers: fromNodeHeaders(request.headers),
        });
        reply.header('Cache-Control', 'private, no-store');
        if (!result || !result.user.isActive) {
            return reply.code(401).send({ error: 'Authentication required' });
        }
        return {
            user: {
                id: result.user.id,
                name: result.user.name,
                email: result.user.email,
                role: result.user.role,
            },
            expiresAt: result.session.expiresAt,
        };
    });
    fastify.get('/auth/status', async (_request, reply) => {
        reply.header('Cache-Control', 'no-store');
        return { emailDeliveryAvailable: isAuthenticationEmailConfigured() };
    });
    fastify.route({
        method: ['GET', 'POST'],
        url: '/auth/*',
        config: {
            rateLimit: { max: 30, timeWindow: '1 minute' },
        },
        async handler(request, reply) {
            const url = new URL(request.url, process.env.BETTER_AUTH_URL || 'http://localhost:4001');
            if (request.method === 'POST' &&
                !isAuthenticationEmailConfigured() &&
                (url.pathname.endsWith('/auth/sign-up/email') ||
                    url.pathname.endsWith('/auth/request-password-reset'))) {
                return reply
                    .code(503)
                    .header('Cache-Control', 'private, no-store')
                    .send({ error: 'Email delivery is not configured' });
            }
            const headers = fromNodeHeaders(request.headers);
            const authRequest = new Request(url, {
                method: request.method,
                headers,
                ...(request.body ? { body: JSON.stringify(request.body) } : {}),
            });
            const response = await auth.handler(authRequest);
            response.headers.forEach((value, key) => {
                if (!['set-cookie', 'content-length', 'content-encoding', 'transfer-encoding'].includes(key.toLowerCase())) {
                    reply.header(key, value);
                }
            });
            const cookies = response.headers.getSetCookie();
            if (cookies.length > 0) {
                reply.header('set-cookie', cookies);
            }
            reply
                .code(response.status)
                .header('Cache-Control', 'private, no-store');
            return reply.send(response.body ? await response.text() : null);
        },
    });
}
//# sourceMappingURL=auth.js.map