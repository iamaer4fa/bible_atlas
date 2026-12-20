import { describe, expect, it } from 'vitest';
import { isTrustedOrigin } from './csrf.js';

describe('trusted browser origins', () => {
  const expectedOrigin = 'https://atlas.example.test';

  it('accepts requests from the configured frontend origin', () => {
    expect(isTrustedOrigin(expectedOrigin, 'same-origin', expectedOrigin)).toBe(true);
    expect(isTrustedOrigin(expectedOrigin, undefined, expectedOrigin)).toBe(true);
  });

  it('rejects missing, cross-site, and untrusted origins', () => {
    expect(isTrustedOrigin(undefined, 'same-origin', expectedOrigin)).toBe(false);
    expect(isTrustedOrigin(expectedOrigin, 'cross-site', expectedOrigin)).toBe(false);
    expect(isTrustedOrigin('https://attacker.example.test', 'same-site', expectedOrigin)).toBe(false);
  });
});
