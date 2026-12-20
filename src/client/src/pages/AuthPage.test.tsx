// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  signInEmail: vi.fn(),
  signUpEmail: vi.fn(),
  requestPasswordReset: vi.fn(),
  resetPassword: vi.fn(),
  getEmailStatus: vi.fn(),
}));

vi.mock('../lib/auth-client', () => ({
  authClient: {
    signIn: { email: mocks.signInEmail },
    signUp: { email: mocks.signUpEmail },
    requestPasswordReset: mocks.requestPasswordReset,
    resetPassword: mocks.resetPassword,
  },
}));

vi.mock('../lib/api', () => ({
  authApi: { getStatus: mocks.getEmailStatus },
}));

import { AuthPage } from './AuthPage';

describe('AuthPage', () => {
  afterEach(() => cleanup());

  beforeEach(() => {
    Object.values(mocks).forEach((mock) => mock.mockReset());
    mocks.signInEmail.mockResolvedValue({ data: {}, error: null });
    mocks.signUpEmail.mockResolvedValue({ data: {}, error: null });
    mocks.getEmailStatus.mockResolvedValue({ emailDeliveryAvailable: true });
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
    const createAccountButton = screen.getByRole('button', { name: 'Create an account' });
    await waitFor(() => expect((createAccountButton as HTMLButtonElement).disabled).toBe(false));
    fireEvent.click(createAccountButton);

    expect(await screen.findByText(/If this address can be registered, a verification link will be sent\./)).toBeTruthy();
    expect(mocks.signUpEmail).toHaveBeenCalledWith(expect.objectContaining({
      name: 'Bible Reader',
      email: 'reader@example.test',
      password: 'a-long-passphrase',
    }));
  });

  it('explains and disables email-dependent actions when SMTP is unavailable', async () => {
    mocks.getEmailStatus.mockResolvedValue({ emailDeliveryAvailable: false });
    render(
      <MemoryRouter initialEntries={['/auth']}>
        <AuthPage />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));
    expect((await screen.findByRole('alert')).textContent).toContain(
      'Account creation and password recovery are unavailable until an email service is configured.',
    );
    expect((screen.getByRole('button', { name: 'Create an account' }) as HTMLButtonElement).disabled).toBe(true);
  });
});
