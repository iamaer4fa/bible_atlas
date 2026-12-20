# Authentication foundation

Bible Atlas keeps public Bible content anonymous and uses Better Auth for account identity and server-managed sessions. Authentication does not grant access to editorial or private-study data by itself; future routes must enforce the relevant role or owner policy in Fastify.

## Configuration

Set `BETTER_AUTH_SECRET` to a unique random value of at least 32 characters. `BETTER_AUTH_URL` must be the externally reachable API origin, and `FRONTEND_URL` must be the exact browser origin. The setup script generates a separate auth secret for new local installations.

Account verification and password recovery require an SMTP service. Configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_FROM`, and, when required by the provider, both `SMTP_USER` and `SMTP_PASS`. Registration is rejected before creating an account when email delivery is not configured. Verification and password-reset links expire after one hour.

`GET /api/auth/status` reports whether SMTP settings are present. The sign-up and password-recovery UI is disabled when they are absent, and the API rejects those requests with `503 Service Unavailable`. Better Auth intentionally returns generic responses for some duplicate or rejected sign-ups, so a “check your email” response by itself does not prove that an account was created or a message was delivered.

Verification and reset emails are sent asynchronously to avoid leaking account existence through mail-server response timing. SMTP configuration being present does not guarantee delivery; delivery failures are logged without recipient addresses or links. Users can retry verification by signing in again or request another password reset when email delivery is available.

Authentication endpoints have both Fastify and Better Auth rate limits. Better Auth's limiter is process-local; before running multiple API replicas, replace it with a shared atomic rate-limit store.

The current SMTP dispatch is best-effort rather than a durable queue. In production, restrict direct access to the API port so authentication traffic reaches the service only through the trusted frontend proxy; replace the mail dispatch with a durable queue/provider workflow before requiring guaranteed delivery or scaling out.

The browser and API should be deployed on the same site so the `SameSite=Lax` session cookie can be used. Production cookies are `Secure` and `HttpOnly`. Better Auth's origin and Fetch Metadata checks remain enabled; do not disable CSRF validation. State-changing editorial endpoints additionally require the configured frontend origin and reject cross-site Fetch Metadata.

## Authorization

New accounts always receive the `USER` role. The role and `isActive` fields cannot be set by sign-up requests, and the database restricts roles to `USER`, `EDITOR`, or `ADMIN`. `requireAuthenticatedUser()` is the backend authorization guard; every editorial endpoint uses an explicit role allowlist. Private-study routes must use the authenticated `request.authUser.id` as the owner filter—never a client-supplied owner ID—and must not grant administrators access to another user's study records.

For self-hosted installations, `bash setup.sh` creates the first administrator automatically if no active, verified administrator exists. By default the login is `admin@bibleatlas.local`; set `BOOTSTRAP_ADMIN_EMAIL` (and optionally `BOOTSTRAP_ADMIN_NAME`) before setup to use a different identity:

```sh
BOOTSTRAP_ADMIN_EMAIL=owner@example.com bash setup.sh
```

Setup generates a unique password, prints it once, and does not store it in `docker/.env`. The bootstrap account is marked verified so the machine owner can sign in without SMTP. On later setup runs, an existing active, verified administrator is left unchanged and its password is neither reset nor revealed. If the selected email already belongs to an account and there is no active, verified administrator, setup stops rather than silently promoting or replacing that account.

For manual recovery or installations not initialized with `setup.sh`, a trusted database operator may promote an existing, verified, active USER account using its exact email:

```sql
UPDATE auth_user
SET role = 'ADMIN', updated_at = CURRENT_TIMESTAMP
WHERE lower(email) = lower('first-admin@example.com')
  AND email_verified = true
  AND is_active = true
  AND role = 'USER'
RETURNING id, email, role;
```

Confirm exactly one row was returned. After bootstrap, administrators can grant USER/EDITOR/ADMIN roles and deactivate accounts through the Administration page. Role and account-status changes are recorded as content revisions; deactivation also revokes all active sessions. An administrator cannot remove their own administrator access or deactivate themselves, and the last active administrator cannot be demoted or deactivated.

## Migration and rollback

`20261220_090000_auth_foundation` is additive. It creates only the identity, session, linked-account, and verification tables, with indexes, role validation, and cascading cleanup of sessions/accounts on user deletion. It does not modify or remove Bible Atlas content.

After taking a database backup, deploy it with:

```sh
npm run db:migrate:deploy --workspace=src/server
```

Do not roll back by dropping these tables after accounts have been created. If the application release must be reverted, revert the application code and retain the additive tables and account data for a later forward migration. A destructive removal requires a reviewed export and recovery plan.

## Current scope

The authentication foundation provides account creation, email verification, sign-in/out, session restoration/revocation, password recovery, inactive-account blocking, and role enforcement. The editorial CMS adds role-gated content review and user-role management. Personal study records, exports, account deletion, and private-data handling are documented in [Personal study data](./personal-study-api.md).
