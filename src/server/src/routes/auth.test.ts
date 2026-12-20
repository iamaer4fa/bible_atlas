import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';

describe('authentication routes', () => {
  let server: FastifyInstance;

  beforeAll(async () => {
    process.env.BETTER_AUTH_SECRET = 'test-only-secret-with-at-least-32-chars';
    process.env.DATABASE_URL ??= 'postgresql://test:test@127.0.0.1:5433/test?schema=public';

    const Fastify = (await import('fastify')).default;
    const { authRoutes } = await import('./auth.js');
    server = Fastify();
    await server.register(authRoutes, { prefix: '/api' });
    await server.ready();
  });

  afterAll(async () => {
    await server.close();
  });

  it('does not disclose a session for an unauthenticated request and prevents caching', async () => {
    const response = await server.inject({ method: 'GET', url: '/api/auth/me' });

    expect(response.statusCode).toBe(401);
    expect(response.headers['cache-control']).toBe('private, no-store');
    expect(response.json()).toEqual({ error: 'Authentication required' });
  });
});
