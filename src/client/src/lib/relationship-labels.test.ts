import { describe, expect, it } from 'vitest';
import { formatRelationshipType } from './relationship-labels';

describe('formatRelationshipType', () => {
  it('displays the God-to-Jesus relationship as Begotten Son', () => {
    expect(formatRelationshipType('begotten_son')).toBe('Begotten Son');
  });
});
