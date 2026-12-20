import type { FastifyReply, FastifyRequest } from 'fastify';

const frontendOrigin = new URL(process.env.FRONTEND_URL || 'http://localhost:4000').origin;

export function isTrustedOrigin(
  origin: string | undefined,
  fetchSite: string | undefined,
  expectedOrigin = frontendOrigin,
) {
  return Boolean(origin) && origin === expectedOrigin && fetchSite !== 'cross-site';
}

export async function requireTrustedOrigin(request: FastifyRequest, reply: FastifyReply) {
  if (!isTrustedOrigin(request.headers.origin, request.headers['sec-fetch-site'])) {
    return reply.code(403).send({ error: 'Request origin is not permitted' });
  }
}
