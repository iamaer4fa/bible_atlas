import { describe, expect, it } from 'vitest';
import { canAccessRole, isUserRole } from './role-policy.js';

describe('authorization role checks', () => {
  it('accepts only the defined application roles', () => {
    expect(isUserRole('USER')).toBe(true);
    expect(isUserRole('EDITOR')).toBe(true);
    expect(isUserRole('ADMIN')).toBe(true);
    expect(isUserRole('SUPER_ADMIN')).toBe(false);
    expect(isUserRole(undefined)).toBe(false);
  });

  it('requires an explicitly allowed role', () => {
    expect(canAccessRole('USER', ['USER'])).toBe(true);
    expect(canAccessRole('ADMIN', ['USER'])).toBe(false);
    expect(canAccessRole('EDITOR', ['EDITOR', 'ADMIN'])).toBe(true);
    expect(canAccessRole('invalid', ['ADMIN'])).toBe(false);
  });
});
