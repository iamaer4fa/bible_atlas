import { createAuthClient } from 'better-auth/react';

const API_BASE = (import.meta as any).env?.VITE_API_URL || window.location.origin;

export const authClient = createAuthClient({
  baseURL: API_BASE,
  fetchOptions: {
    credentials: 'include',
  },
});
