const frontendOrigin = new URL(process.env.FRONTEND_URL || 'http://localhost:4000').origin;
export function isTrustedOrigin(origin, fetchSite, expectedOrigin = frontendOrigin) {
    return Boolean(origin) && origin === expectedOrigin && fetchSite !== 'cross-site';
}
export async function requireTrustedOrigin(request, reply) {
    if (!isTrustedOrigin(request.headers.origin, request.headers['sec-fetch-site'])) {
        return reply.code(403).send({ error: 'Request origin is not permitted' });
    }
}
//# sourceMappingURL=csrf.js.map