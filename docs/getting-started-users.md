# Getting started with a Bible Atlas account

## First administrator account

`bash setup.sh` creates the first administrator when no active, verified administrator exists. By default, the login email is `admin@bibleatlas.local`; setup generates a unique password and prints both credentials once. There is no shared or hard-coded password. Save the generated password in a password manager.

Choose a different administrator email on first setup by running:

```sh
BOOTSTRAP_ADMIN_EMAIL=owner@example.com bash setup.sh
```

You can also set `BOOTSTRAP_ADMIN_NAME`. The bootstrap account is marked verified so the machine owner can sign in without configuring SMTP. If an active, verified administrator already exists, rerunning setup leaves it unchanged and does not display or reset its password. If the chosen email already belongs to an account and no active, verified administrator exists, setup stops rather than promote or overwrite that account.

Other accounts are created through sign-up, receive the `USER` role, and need email verification.

## Email verification is required

Sign-up, email verification, and password recovery require a working SMTP service. Without it, the account form reports that email-dependent actions are unavailable and the API rejects sign-up and password-reset requests. A previous generic “check your email” response did not guarantee that an account was created or that an email was sent; the authentication provider deliberately uses generic responses for some rejected or duplicate sign-ups.

After a successful sign-up, open the verification link from the email before signing in. The password is the one you chose during registration; it is not emailed to you.

## Test email locally with Mailpit

The optional `mail` Compose profile runs Mailpit, a local email catcher. It does not send mail to real inboxes.

1. Run `bash setup.sh [postgres_password]` from the repository root if you still need to complete initial setup.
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
