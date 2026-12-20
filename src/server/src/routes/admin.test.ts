import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import type { CurrentEntity, EntityType, Operation } from './admin.js';
import type { AuthenticatedUser } from '../lib/authorization.js';

const editor: AuthenticatedUser = {
  id: 'editor-id',
  name: 'Test Editor',
  email: 'editor@example.test',
  role: 'EDITOR',
};

describe('editorial content rules', () => {
  let makeNextValues: (
    entityType: EntityType,
    operation: Operation,
    submitted: Record<string, unknown>,
    current: CurrentEntity,
    role: AuthenticatedUser['role'],
  ) => Record<string, unknown>;
  let stableJson: (value: unknown) => string;

  beforeAll(async () => {
    process.env.BETTER_AUTH_SECRET = 'test-only-secret-with-at-least-32-chars';
    process.env.DATABASE_URL ??= 'postgresql://test:test@127.0.0.1:5433/test?schema=public';
    ({ makeNextValues, stableJson } = await import('./admin.js'));
  });

  it('compares revision snapshots independent of JSON object key order', () => {
    expect(stableJson({ nested: { second: 2, first: 1 }, value: true }))
      .toBe(stableJson({ value: true, nested: { first: 1, second: 2 } }));
  });

  it('preserves explicit parent-to-child relationship direction', () => {
    const values = makeNextValues('relationship', 'CREATE', {
      sourceCharacterId: '00000000-0000-4000-8000-000000000001',
      targetCharacterId: '00000000-0000-4000-8000-000000000002',
      relationshipType: 'parent',
      relationshipDirection: 'unidirectional',
    }, null, 'EDITOR');

    expect(values).toMatchObject({
      sourceCharacterId: '00000000-0000-4000-8000-000000000001',
      targetCharacterId: '00000000-0000-4000-8000-000000000002',
      relationshipType: 'parent',
    });
  });

  it('rejects self-relationships and self-parentage', () => {
    const id = '00000000-0000-4000-8000-000000000001';
    expect(() => makeNextValues('relationship', 'CREATE', {
      sourceCharacterId: id,
      targetCharacterId: id,
      relationshipType: 'parent',
    }, null, 'EDITOR')).toThrow('A character cannot have a relationship with itself');

    expect(() => makeNextValues('genealogy', 'CREATE', {
      parentId: id,
      childId: id,
    }, null, 'EDITOR')).toThrow('A character cannot be their own parent');
  });

  it('requires parent and begotten-son assertions to be directed', () => {
    expect(() => makeNextValues('relationship', 'CREATE', {
      sourceCharacterId: '00000000-0000-4000-8000-000000000001',
      targetCharacterId: '00000000-0000-4000-8000-000000000002',
      relationshipType: 'parent',
      relationshipDirection: 'bidirectional',
    }, null, 'EDITOR')).toThrow('Parent and begotten-son relationships must be directed');
  });

  it('rejects duplicate Scripture evidence on a relationship proposal', () => {
    const verseId = '00000000-0000-4000-8000-000000000003';
    const evidence = { verseId, evidenceType: 'direct_statement', supportingNote: null };
    expect(() => makeNextValues('relationship', 'CREATE', {
      sourceCharacterId: '00000000-0000-4000-8000-000000000001',
      targetCharacterId: '00000000-0000-4000-8000-000000000002',
      relationshipType: 'parent',
      evidences: [evidence, evidence],
    }, null, 'EDITOR')).toThrow('A verse and evidence type may only be included once');
  });

  it('prevents editors from setting character review status', () => {
    expect(() => makeNextValues('character', 'CREATE', {
      canonicalName: 'Test Character',
      slug: 'test-character',
      characterCategory: 'human',
      dataStatus: 'verified',
    }, null, 'EDITOR')).toThrow('Only administrators may set character review status');
  });

  it('archives a character without deleting it or changing its identity', () => {
    const existing = {
      archived: false,
      values: {
        canonicalName: 'Test Character',
        slug: 'test-character',
        description: null,
        characterCategory: 'human',
        biography: null,
        dataStatus: 'verified',
        primaryTranslationId: null,
      },
    };
    const values = makeNextValues('character', 'ARCHIVE', {}, existing, 'ADMIN');
    expect(values).toMatchObject({ canonicalName: 'Test Character', slug: 'test-character', dataStatus: 'archived' });
  });

  it('protects imported genealogy assertions from editorial modification', () => {
    const current = {
      archived: false,
      values: {
        parentId: '00000000-0000-4000-8000-000000000001',
        childId: '00000000-0000-4000-8000-000000000002',
        sourceType: 'genesis_5',
      },
    };
    expect(() => makeNextValues('genealogy', 'UPDATE', {}, current, 'ADMIN'))
      .toThrow('Imported genealogy assertions cannot be edited');
  });

  it('rejects event chronology whose end precedes its start', () => {
    expect(() => makeNextValues('event', 'CREATE', {
      name: 'Test event',
      chronologyStart: 10,
      chronologyEnd: 5,
    }, null, 'EDITOR')).toThrow('Chronology end must not precede chronology start');
  });
});

describe('editorial API authorization', () => {
  let server: FastifyInstance;

  beforeAll(async () => {
    process.env.BETTER_AUTH_SECRET = 'test-only-secret-with-at-least-32-chars';
    process.env.DATABASE_URL ??= 'postgresql://test:test@127.0.0.1:5433/test?schema=public';
    const Fastify = (await import('fastify')).default;
    const { adminRoutes } = await import('./admin.js');
    server = Fastify();
    await server.register(adminRoutes, { prefix: '/api' });
    await server.ready();
  });

  afterAll(async () => {
    await server.close();
  });

  it('requires authentication and marks reference data as non-cacheable', async () => {
    const response = await server.inject({ method: 'GET', url: '/api/admin/reference-data' });
    expect(response.statusCode).toBe(401);
    expect(response.headers['cache-control']).toBe('private, no-store');
    expect(response.json()).toEqual({ error: 'Authentication required' });
  });

  it('does not disclose whether a submitted change is valid before authentication', async () => {
    const response = await server.inject({
      method: 'POST',
      url: '/api/admin/changes',
      payload: { entityType: 'character', operation: 'CREATE', values: {} },
    });
    expect(response.statusCode).toBe(401);
    expect(response.headers['cache-control']).toBe('private, no-store');
  });

  it('requires authentication to create a user and prevents caching', async () => {
    const response = await server.inject({
      method: 'POST',
      url: '/api/admin/users',
      headers: { 'content-type': 'application/json' },
      payload: {
        name: 'New User',
        email: 'new-user@example.test',
        password: 'a-long-test-password',
        changeReason: 'Administrative account provisioning for a new team member.',
      },
    });
    expect(response.statusCode).toBe(401);
    expect(response.headers['cache-control']).toBe('private, no-store');
    expect(response.json()).toEqual({ error: 'Authentication required' });
  });
});
