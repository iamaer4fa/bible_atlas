# Getting started with a Bible Atlas account

## There is no default account

Bible Atlas does not create a default administrator, demo user, or shared password during setup. Choose your own password when creating an account; passwords must be at least 12 characters. New accounts start with the `USER` role.

To create the first administrator, register and verify an account, then have a trusted operator follow the bootstrap steps in [Authentication and administrator setup](./authentication.md#authorization). Do not share or hard-code an administrator password.

## Email verification is required

Sign-up, email verification, and password recovery require a working SMTP service. Without it, the account form reports that email-dependent actions are unavailable and the API rejects sign-up and password-reset requests. A previous generic “check your email” response did not guarantee that an account was created or that an email was sent; the authentication provider deliberately uses generic responses for some rejected or duplicate sign-ups.

After a successful sign-up, open the verification link from the email before signing in. The password is the one you chose during registration; it is not emailed to you.

## Test email locally with Mailpit

The optional `mail` Compose profile runs Mailpit, a local email catcher. It does not send mail to real inboxes.

1. Run `bash setup.sh [postgres_password]` from the repository root.
2. Add these settings to `docker/.env`:

   ```dotenv
   SMTP_HOST=mailpit
   SMTP_PORT=1025
   SMTP_FROM=Bible Atlas <no-reply@example.test>
   SMTP_USER=
   SMTP_PASS=
   ```

3. Start Mailpit and recreate the API so it reads the SMTP settings:

   ```sh
   cd docker
   docker compose --profile mail up -d mailpit
   docker compose up -d --force-recreate api
   ```

4. Open <http://localhost:8025>, create an account in Bible Atlas, then open its verification email in Mailpit.

`setup.sh` rewrites `docker/.env`; if you run it again, re-add the SMTP settings afterward. For a real email provider, use its SMTP host, port, sender address, and credentials instead. `SMTP_USER` and `SMTP_PASS` must either both be set or both be empty.

For administrator security, deployment, and configuration details, see [Authentication](./authentication.md).
