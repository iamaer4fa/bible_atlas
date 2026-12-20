import { describe, expect, it } from 'vitest';
import { hashPassword, verifyPassword } from './password.js';

describe('password hashing', () => {
  it('stores passwords with Argon2id and rejects a different password', async () => {
    const hash = await hashPassword('a-long-example-passphrase');

    expect(hash.startsWith('$argon2id$')).toBe(true);
    await expect(verifyPassword(hash, 'a-long-example-passphrase')).resolves.toBe(true);
    await expect(verifyPassword(hash, 'a-different-passphrase')).resolves.toBe(false);
  });
});
