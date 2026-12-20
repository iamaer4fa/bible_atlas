import { FormEvent, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { authClient } from '../lib/auth-client';
import { authApi } from '../lib/api';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/Card';
import { Input } from '../components/ui/Input';

type AuthMode = 'sign-in' | 'sign-up' | 'forgot-password' | 'reset-password';

export function AuthPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const resetToken = searchParams.get('token');
  const [mode, setMode] = useState<AuthMode>(resetToken ? 'reset-password' : 'sign-in');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState(
    searchParams.get('verified') ? 'Email verified. You can now sign in.' : '',
  );
  const [error, setError] = useState(
    searchParams.get('error') ? 'This link is invalid or expired. Request a new email and try again.' : '',
  );
  const [emailDeliveryStatus, setEmailDeliveryStatus] = useState<
    'checking' | 'available' | 'unavailable' | 'error'
  >('checking');
  const [busy, setBusy] = useState(false);
  const needsEmailDelivery = mode === 'sign-up' || mode === 'forgot-password';

  useEffect(() => {
    let active = true;
    authApi.getStatus()
      .then(({ emailDeliveryAvailable }) => {
        if (active) setEmailDeliveryStatus(emailDeliveryAvailable ? 'available' : 'unavailable');
      })
      .catch(() => {
        if (active) setEmailDeliveryStatus('error');
      });
    return () => { active = false; };
  }, []);

  const clearFeedback = () => {
    setMessage('');
    setError('');
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    clearFeedback();
    setBusy(true);

    try {
      if (mode === 'sign-in') {
        const result = await authClient.signIn.email({ email, password });
        if (result.error) {
          setError('Sign-in failed. Check your email and password. If your email is not verified, a new verification message may be sent.');
          return;
        }
        navigate('/', { replace: true });
      } else if (mode === 'sign-up') {
        const result = await authClient.signUp.email({
          name,
          email,
          password,
          callbackURL: `${window.location.origin}/auth?verified=1`,
        });
        if (result.error) {
          setError('We could not create the account. Check the details and try again.');
          return;
        }
        setMessage('If this address can be registered, a verification link will be sent. Check your inbox and spam folder. If you already have an account, sign in or reset your password.');
      } else if (mode === 'forgot-password') {
        const result = await authClient.requestPasswordReset({
          email,
          redirectTo: `${window.location.origin}/auth`,
        });
        if (result.error) {
          setError('We could not process the request. Please try again later.');
          return;
        }
        setMessage('If an account is eligible, password-reset instructions will be sent by email.');
      } else {
        if (!resetToken) {
          setError('This password-reset link is invalid or expired.');
          return;
        }
        const result = await authClient.resetPassword({
          newPassword: password,
          token: resetToken,
        });
        if (result.error) {
          setError('This password-reset link is invalid or expired.');
          return;
        }
        setMode('sign-in');
        setPassword('');
        setMessage('Password updated. Sign in with your new password.');
      }
    } catch {
      setError('The authentication service is unavailable. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const title = {
    'sign-in': 'Sign in',
    'sign-up': 'Create an account',
    'forgot-password': 'Reset your password',
    'reset-password': 'Choose a new password',
  }[mode];

  return (
    <div className="mx-auto max-w-md">
      <Card>
        <CardHeader>
          <CardTitle>{title}</CardTitle>
          <CardDescription>
            Sign in to keep your notes, highlights, bookmarks, and reading progress private to your account.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {needsEmailDelivery && emailDeliveryStatus === 'checking' && (
            <p role="status" className="mb-4 text-sm text-stone-600">Checking email service availability…</p>
          )}
          {needsEmailDelivery && emailDeliveryStatus === 'unavailable' && (
            <p role="alert" className="mb-4 text-sm text-amber-900">
              Account creation and password recovery are unavailable until an email service is configured. Contact the administrator.
            </p>
          )}
          {needsEmailDelivery && emailDeliveryStatus === 'error' && (
            <p role="alert" className="mb-4 text-sm text-red-700">
              Could not check email service availability. Please retry later or contact the administrator.
            </p>
          )}

          <form onSubmit={submit} className="space-y-4">
            {mode === 'sign-up' && (
              <div>
                <label className="label" htmlFor="auth-name">Name</label>
                <Input
                  id="auth-name"
                  autoComplete="name"
                  required
                  maxLength={100}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                />
              </div>
            )}

            {mode !== 'reset-password' && (
              <div>
                <label className="label" htmlFor="auth-email">Email</label>
                <Input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                />
              </div>
            )}

            {mode !== 'forgot-password' && (
              <div>
                <label className="label" htmlFor="auth-password">
                  {mode === 'reset-password' ? 'New password' : 'Password'}
                </label>
                <Input
                  id="auth-password"
                  type="password"
                  autoComplete={mode === 'sign-in' ? 'current-password' : 'new-password'}
                  required
                  minLength={mode === 'sign-in' ? 1 : 12}
                  maxLength={128}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                />
                {mode !== 'sign-in' && (
                  <p className="mt-1 text-sm text-stone-500">Use at least 12 characters.</p>
                )}
              </div>
            )}

            {message && <p role="status" className="text-sm text-green-800">{message}</p>}
            {error && <p role="alert" className="text-sm text-red-700">{error}</p>}

            <Button
              type="submit"
              className="w-full"
              disabled={busy || (needsEmailDelivery && emailDeliveryStatus !== 'available')}
            >
              {busy ? 'Please wait…' : title}
            </Button>
          </form>

          <div className="mt-5 flex flex-wrap justify-between gap-3 text-sm">
            {mode === 'sign-in' && (
              <>
                <button className="text-primary-700 hover:underline" onClick={() => { clearFeedback(); setMode('sign-up'); }}>
                  Create account
                </button>
                <button className="text-primary-700 hover:underline" onClick={() => { clearFeedback(); setMode('forgot-password'); }}>
                  Forgot password?
                </button>
              </>
            )}
            {mode === 'sign-up' && (
              <button className="text-primary-700 hover:underline" onClick={() => { clearFeedback(); setMode('sign-in'); }}>
                Already have an account? Sign in
              </button>
            )}
            {(mode === 'forgot-password' || mode === 'reset-password') && (
              <button className="text-primary-700 hover:underline" onClick={() => { clearFeedback(); setMode('sign-in'); }}>
                Back to sign in
              </button>
            )}
            <Link to="/" className="text-stone-600 hover:underline">Return to Bible Atlas</Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
