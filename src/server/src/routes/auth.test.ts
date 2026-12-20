import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { FastifyInstance } from 'fastify';

describe('authentication routes', () => {
  let server: FastifyInstance;

  beforeAll(async () => {
    process.env.BETTER_AUTH_SECRET = 'test-only-secret-with-at-least-32-chars';
    process.env.DATABASE_URL ??= 'postgresql://test:test@127.0.0.1:5433/test?schema=public';
    vi.stubEnv('SMTP_HOST', '');
    vi.stubEnv('SMTP_FROM', '');
    vi.stubEnv('SMTP_PORT', '587');
    vi.stubEnv('SMTP_USER', '');
    vi.stubEnv('SMTP_PASS', '');

    const Fastify = (await import('fastify')).default;
    const { authRoutes } = await import('./auth.js');
    server = Fastify();
    await server.register(authRoutes, { prefix: '/api' });
    await server.ready();
  });

  afterAll(async () => {
    await server.close();
    vi.unstubAllEnvs();
  });

  it('does not disclose a session for an unauthenticated request and prevents caching', async () => {
    const response = await server.inject({ method: 'GET', url: '/api/auth/me' });

    expect(response.statusCode).toBe(401);
    expect(response.headers['cache-control']).toBe('private, no-store');
    expect(response.json()).toEqual({ error: 'Authentication required' });
  });

  it('reports unavailable email delivery and rejects registration before Better Auth runs', async () => {
    const status = await server.inject({ method: 'GET', url: '/api/auth/status' });
    const signup = await server.inject({
      method: 'POST',
      url: '/api/auth/sign-up/email',
      headers: { 'content-type': 'application/json' },
      payload: { name: 'Test Reader', email: 'new-reader@example.test', password: 'a-long-test-password' },
    });
    const passwordReset = await server.inject({
      method: 'POST',
      url: '/api/auth/request-password-reset',
      headers: { 'content-type': 'application/json' },
      payload: { email: 'reader@example.test', redirectTo: 'http://localhost:4000/auth' },
    });

    expect(status.statusCode).toBe(200);
    expect(status.json()).toEqual({ emailDeliveryAvailable: false });
    expect(status.headers['cache-control']).toBe('no-store');
    expect(signup.statusCode).toBe(503);
    expect(signup.json()).toEqual({ error: 'Email delivery is not configured' });
    expect(signup.headers['cache-control']).toBe('private, no-store');
    expect(passwordReset.statusCode).toBe(503);
    expect(passwordReset.json()).toEqual({ error: 'Email delivery is not configured' });
  });
});
