import { describe, expect, it } from 'vitest';
import { relationshipGraphQuerySchema } from './relationships.js';

describe('relationship graph query limits', () => {
  it('defaults to direct relationships and rejects depths beyond the supported maximum', () => {
    const center = '00000000-0000-4000-8000-000000000001';

    expect(relationshipGraphQuerySchema.parse({ center })).toMatchObject({
      depth: 1,
      limit: 200,
    });
    expect(relationshipGraphQuerySchema.safeParse({ center, depth: 6 }).success).toBe(false);
    expect(relationshipGraphQuerySchema.safeParse({ center, depth: 5 }).success).toBe(true);
  });
});
