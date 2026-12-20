import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';

describe('private study routes', () => {
  let server: FastifyInstance;

  beforeAll(async () => {
    process.env.BETTER_AUTH_SECRET = 'test-only-secret-with-at-least-32-chars';
    process.env.DATABASE_URL ??= 'postgresql://test:test@127.0.0.1:5433/test?schema=public';

    const Fastify = (await import('fastify')).default;
    const routes = (await import('./index.js')).default;
    server = Fastify();
    await server.register(routes, { prefix: '/api' });
    await server.ready();
  });

  afterAll(async () => {
    await server.close();
  });

  it('requires authentication and prevents caching private study responses', async () => {
    const response = await server.inject({
      method: 'GET',
      url: '/api/study/annotations?bibleBookId=00000000-0000-4000-8000-000000000001&chapterNumber=1',
    });

    expect(response.statusCode).toBe(401);
    expect(response.headers['cache-control']).toBe('private, no-store');
    expect(response.headers.pragma).toBe('no-cache');
    expect(response.json()).toEqual({ error: 'Authentication required' });
  });

  it('does not allow anonymous note creation', async () => {
    const response = await server.inject({
      method: 'POST',
      url: '/api/study/notes',
      headers: { origin: 'http://localhost:4000', 'content-type': 'application/json' },
      payload: { content: 'Private text' },
    });

    expect(response.statusCode).toBe(401);
    expect(response.headers['cache-control']).toBe('private, no-store');
    expect(response.json()).toEqual({ error: 'Authentication required' });
  });

  it('protects mapping review and personal export endpoints from anonymous access', async () => {
    const mappingResponse = await server.inject({
      method: 'GET',
      url: '/api/admin/passage-mappings',
    });
    const exportResponse = await server.inject({
      method: 'GET',
      url: '/api/study/export',
    });

    expect(mappingResponse.statusCode).toBe(401);
    expect(mappingResponse.headers['cache-control']).toBe('private, no-store');
    expect(exportResponse.statusCode).toBe(401);
    expect(exportResponse.headers['cache-control']).toBe('private, no-store');
    expect(exportResponse.headers.pragma).toBe('no-cache');
  });

  it('does not permit anonymous account deletion', async () => {
    const response = await server.inject({
      method: 'DELETE',
      url: '/api/auth/account',
      headers: { origin: 'http://localhost:4000', 'content-type': 'application/json' },
      payload: { confirmation: 'DELETE MY ACCOUNT', password: 'not-a-real-password' },
    });

    expect(response.statusCode).toBe(401);
    expect(response.headers['cache-control']).toBe('private, no-store');
  });
});
