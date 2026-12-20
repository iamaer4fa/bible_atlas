import { afterEach, describe, expect, it, vi } from 'vitest';
import { isAuthenticationEmailConfigured } from './auth-email.js';

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('authentication email configuration', () => {
  it('requires a valid mail server and sender before account creation', () => {
    vi.stubEnv('SMTP_HOST', '');
    vi.stubEnv('SMTP_FROM', '');
    vi.stubEnv('SMTP_PORT', '587');

    expect(isAuthenticationEmailConfigured()).toBe(false);
  });

  it('rejects partial SMTP credentials', () => {
    vi.stubEnv('SMTP_HOST', 'smtp.example.test');
    vi.stubEnv('SMTP_FROM', 'Bible Atlas <no-reply@example.test>');
    vi.stubEnv('SMTP_USER', 'mailer');
    vi.stubEnv('SMTP_PASS', '');

    expect(isAuthenticationEmailConfigured()).toBe(false);
  });

  it('accepts a complete SMTP configuration', () => {
    vi.stubEnv('SMTP_HOST', 'smtp.example.test');
    vi.stubEnv('SMTP_FROM', 'Bible Atlas <no-reply@example.test>');
    vi.stubEnv('SMTP_PORT', '587');
    vi.stubEnv('SMTP_USER', 'mailer');
    vi.stubEnv('SMTP_PASS', 'secret');

    expect(isAuthenticationEmailConfigured()).toBe(true);
  });
});
