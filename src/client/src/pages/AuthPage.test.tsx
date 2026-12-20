// @vitest-environment jsdom

import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  signInEmail: vi.fn(),
  signUpEmail: vi.fn(),
  requestPasswordReset: vi.fn(),
  resetPassword: vi.fn(),
}));

vi.mock('../lib/auth-client', () => ({
  authClient: {
    signIn: { email: mocks.signInEmail },
    signUp: { email: mocks.signUpEmail },
    requestPasswordReset: mocks.requestPasswordReset,
    resetPassword: mocks.resetPassword,
  },
}));

import { AuthPage } from './AuthPage';

describe('AuthPage', () => {
  beforeEach(() => {
    Object.values(mocks).forEach((mock) => mock.mockReset());
    mocks.signInEmail.mockResolvedValue({ data: {}, error: null });
    mocks.signUpEmail.mockResolvedValue({ data: {}, error: null });
  });

  it('signs in and returns the user to the public Atlas', async () => {
    render(
      <MemoryRouter initialEntries={['/auth']}>
        <Routes>
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/" element={<p>Atlas home</p>} />
        </Routes>
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'reader@example.test' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'correct-password' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByText('Atlas home')).toBeTruthy();
    expect(mocks.signInEmail).toHaveBeenCalledWith({
      email: 'reader@example.test',
      password: 'correct-password',
    });
  });

  it('requests verification after account creation', async () => {
    render(
      <MemoryRouter initialEntries={['/auth']}>
        <AuthPage />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Bible Reader' } });
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'reader@example.test' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'a-long-passphrase' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create an account' }));

    expect((await screen.findByRole('status')).textContent).toBe(
      'Check your email for a verification link before signing in.',
    );
    expect(mocks.signUpEmail).toHaveBeenCalledWith(expect.objectContaining({
      name: 'Bible Reader',
      email: 'reader@example.test',
      password: 'a-long-passphrase',
    }));
  });
});
