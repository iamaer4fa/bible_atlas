# Authentication foundation

Bible Atlas keeps public Bible content anonymous and uses Better Auth for account identity and server-managed sessions. Authentication does not grant access to editorial or private-study data by itself; future routes must enforce the relevant role or owner policy in Fastify.

## Configuration

Set `BETTER_AUTH_SECRET` to a unique random value of at least 32 characters. `BETTER_AUTH_URL` must be the externally reachable API origin, and `FRONTEND_URL` must be the exact browser origin. The setup script generates a separate auth secret for new local installations.

Account verification and password recovery require an SMTP service. Configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_FROM`, and, when required by the provider, both `SMTP_USER` and `SMTP_PASS`. Registration is rejected before creating an account when email delivery is not configured. Verification and password-reset links expire after one hour.

Verification and reset emails are sent asynchronously to avoid leaking account existence through mail-server response timing. Delivery failures are logged without recipient addresses or links; users can retry verification by signing in again or request another password reset.

Authentication endpoints have both Fastify and Better Auth rate limits. Better Auth's limiter is process-local; before running multiple API replicas, replace it with a shared atomic rate-limit store.

The current SMTP dispatch is best-effort rather than a durable queue. In production, restrict direct access to the API port so authentication traffic reaches the service only through the trusted frontend proxy; replace the mail dispatch with a durable queue/provider workflow before requiring guaranteed delivery or scaling out.

The browser and API should be deployed on the same site so the `SameSite=Lax` session cookie can be used. Production cookies are `Secure` and `HttpOnly`. Better Auth's origin and Fetch Metadata checks remain enabled; do not disable CSRF validation.

## Authorization

New accounts always receive the `USER` role. The role and `isActive` fields cannot be set by sign-up requests, and the database restricts roles to `USER`, `EDITOR`, or `ADMIN`. `requireAuthenticatedUser()` is the backend guard for future routes; pass an explicit role allowlist for editorial/admin endpoints. Private-study routes must use the authenticated `request.authUser.id` as the owner filter—never a client-supplied owner ID—and must not grant administrators access to another user's study records.

No role-promotion endpoint is exposed in this phase. Until the editorial CMS exists, role changes are an operator-controlled database action and should be recorded through the future audit system.

## Migration and rollback

`20261220_090000_auth_foundation` is additive. It creates only the identity, session, linked-account, and verification tables, with indexes, role validation, and cascading cleanup of sessions/accounts on user deletion. It does not modify or remove Bible Atlas content.

After taking a database backup, deploy it with:

```sh
npm run db:migrate:deploy --workspace=src/server
```

Do not roll back by dropping these tables after accounts have been created. If the application release must be reverted, revert the application code and retain the additive tables and account data for a later forward migration. A destructive removal requires a reviewed export and recovery plan.

## Current scope

This phase provides account creation, email verification, sign-in/out, session restoration/revocation, password recovery, inactive-account blocking, and role-guard scaffolding. It does not yet expose private study records or editorial content routes; those remain subsequent phases.
