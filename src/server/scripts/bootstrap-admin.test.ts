import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  transaction: vi.fn(),
  hashPassword: vi.fn(),
  disconnect: vi.fn(),
  tx: {
    $queryRaw: vi.fn(),
    user: {
      findFirst: vi.fn(),
      create: vi.fn(),
    },
    account: {
      create: vi.fn(),
    },
  },
}));

vi.mock('../src/lib/password.js', () => ({
  hashPassword: mocks.hashPassword,
}));

vi.mock('../src/lib/prisma.js', () => ({
  prisma: {
    $transaction: mocks.transaction,
    $disconnect: mocks.disconnect,
  },
}));

import { bootstrapAdmin } from './bootstrap-admin.js';

describe('bootstrap administrator', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv('BOOTSTRAP_ADMIN_EMAIL', 'owner@example.test');
    mocks.transaction.mockImplementation(
      async (callback: (tx: typeof mocks.tx) => Promise<unknown>) => callback(mocks.tx),
    );
    mocks.hashPassword.mockResolvedValue('$argon2id$test-hash');
    mocks.tx.$queryRaw.mockResolvedValue([{ '?column?': 1 }]);
    mocks.tx.user.findFirst.mockReset().mockResolvedValue(null);
    mocks.tx.user.create.mockResolvedValue({ id: 'admin-id', email: 'owner@example.test' });
    mocks.tx.account.create.mockResolvedValue({});
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it('creates a verified administrator with a hashed credential and prints the password once', async () => {
    await bootstrapAdmin();

    expect(mocks.tx.$queryRaw).toHaveBeenCalledOnce();
    expect(mocks.tx.user.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        email: 'owner@example.test',
        emailVerified: true,
        role: 'ADMIN',
        isActive: true,
      }),
      select: { id: true, email: true },
    });
    expect(mocks.hashPassword).toHaveBeenCalledWith(expect.stringMatching(/^[A-Za-z0-9_-]{32}$/));
    expect(mocks.tx.account.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        accountId: 'admin-id',
        providerId: 'credential',
        userId: 'admin-id',
        password: '$argon2id$test-hash',
      }),
    });
    expect(console.log).toHaveBeenCalledWith(expect.stringMatching(/^Password: [A-Za-z0-9_-]{32}$/));
  });

  it('leaves an existing active administrator unchanged without generating a password', async () => {
    mocks.tx.user.findFirst.mockResolvedValueOnce({ email: 'existing@example.test' });

    await bootstrapAdmin();

    expect(mocks.tx.user.create).not.toHaveBeenCalled();
    expect(mocks.tx.account.create).not.toHaveBeenCalled();
    expect(mocks.hashPassword).not.toHaveBeenCalled();
    expect(console.log).toHaveBeenCalledWith(expect.stringContaining('No account was changed'));
  });

  it('does not promote or overwrite an account using the requested bootstrap email', async () => {
    mocks.tx.user.findFirst
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ email: 'owner@example.test' });

    await expect(bootstrapAdmin()).rejects.toThrow('that address already belongs to an account');

    expect(mocks.tx.user.create).not.toHaveBeenCalled();
    expect(mocks.tx.account.create).not.toHaveBeenCalled();
    expect(mocks.hashPassword).not.toHaveBeenCalled();
  });
});
