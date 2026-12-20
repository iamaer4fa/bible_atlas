import { randomBytes, randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { z } from 'zod';
import { hashPassword } from '../src/lib/password.js';
import { prisma } from '../src/lib/prisma.js';

export async function bootstrapAdmin() {
  const parsedEmail = z.string().email().safeParse(
    process.env.BOOTSTRAP_ADMIN_EMAIL?.trim() || 'admin@bibleatlas.local',
  );
  if (!parsedEmail.success) {
    throw new Error('BOOTSTRAP_ADMIN_EMAIL must be a valid email address');
  }

  const email = parsedEmail.data.toLowerCase();
  const name = process.env.BOOTSTRAP_ADMIN_NAME?.trim() || 'Bible Atlas Administrator';

  const result = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`
      WITH admin_lock AS MATERIALIZED (
        SELECT pg_advisory_xact_lock(284729, 12026)
      )
      SELECT 1 FROM admin_lock
    `;

    const existingAdmin = await tx.user.findFirst({
      where: { role: 'ADMIN', isActive: true, emailVerified: true },
      select: { email: true },
    });
    if (existingAdmin) {
      return { created: false, email: existingAdmin.email };
    }

    const existingUser = await tx.user.findFirst({
      where: { email: { equals: email, mode: 'insensitive' } },
      select: { email: true },
    });
    if (existingUser) {
      throw new Error(
        `Cannot bootstrap ${email}: that address already belongs to an account. Set BOOTSTRAP_ADMIN_EMAIL to a new address or use the manual promotion instructions in docs/authentication.md.`,
      );
    }

    const generatedPassword = randomBytes(24).toString('base64url');
    const passwordHash = await hashPassword(generatedPassword);
    const user = await tx.user.create({
      data: {
        id: randomUUID(),
        name,
        email,
        emailVerified: true,
        role: 'ADMIN',
        isActive: true,
      },
      select: { id: true, email: true },
    });
    await tx.account.create({
      data: {
        id: randomUUID(),
        accountId: user.id,
        providerId: 'credential',
        userId: user.id,
        password: passwordHash,
      },
    });

    return { created: true, email: user.email, password: generatedPassword };
  });

  if (!result.created) {
    console.log(`An active, verified administrator already exists (${result.email}).`);
    console.log('No account was changed and no password was generated or displayed.');
    return;
  }

  console.log('Initial administrator created. Save these credentials in a password manager:');
  console.log(`Email: ${result.email}`);
  console.log(`Password: ${result.password}`);
  console.log('This generated password is shown only once and is not saved in docker/.env.');
}

async function main() {
  try {
    await bootstrapAdmin();
  } catch (error) {
    console.error('Administrator bootstrap failed:', error);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  void main();
}
