import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { prisma } from './prisma.js';
import { isAuthenticationEmailConfigured, queueAuthenticationEmail } from './auth-email.js';
import { hashPassword, verifyPassword } from './password.js';
const secret = process.env.BETTER_AUTH_SECRET;
if (!secret || secret.length < 32) {
    throw new Error('BETTER_AUTH_SECRET must be set to at least 32 characters');
}
const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:4000';
const isProduction = process.env.NODE_ENV === 'production';
export const auth = betterAuth({
    appName: 'Bible Atlas',
    baseURL: process.env.BETTER_AUTH_URL || 'http://localhost:4001',
    secret,
    database: prismaAdapter(prisma, { provider: 'postgresql', transaction: true }),
    trustedOrigins: [frontendUrl],
    telemetry: { enabled: false },
    rateLimit: {
        enabled: true,
        window: 60,
        max: 100,
        customRules: {
            '/sign-in/email': { window: 600, max: 10 },
            '/sign-up/email': { window: 3600, max: 10 },
            '/request-password-reset': { window: 3600, max: 5 },
        },
    },
    emailAndPassword: {
        enabled: true,
        minPasswordLength: 12,
        maxPasswordLength: 128,
        requireEmailVerification: true,
        revokeSessionsOnPasswordReset: true,
        resetPasswordTokenExpiresIn: 3600,
        customSyntheticUser: ({ coreFields, additionalFields, id }) => ({
            ...coreFields,
            ...additionalFields,
            id,
        }),
        password: {
            hash: hashPassword,
            verify: ({ hash, password }) => verifyPassword(hash, password),
        },
        sendResetPassword: async ({ user, url }) => {
            await queueAuthenticationEmail({
                to: user.email,
                subject: 'Reset your Bible Atlas password',
                purpose: 'Use this one-time link to reset your Bible Atlas password.',
                url,
            });
        },
    },
    emailVerification: {
        sendOnSignUp: true,
        sendOnSignIn: true,
        expiresIn: 3600,
        autoSignInAfterVerification: false,
        sendVerificationEmail: async ({ user, url }) => {
            await queueAuthenticationEmail({
                to: user.email,
                subject: 'Verify your Bible Atlas email',
                purpose: 'Verify your email address to activate your Bible Atlas account.',
                url,
            });
        },
    },
    user: {
        validateUserInfo: async ({ source }) => {
            if (source.action === 'create-user' &&
                source.method === 'email-password' &&
                !isAuthenticationEmailConfigured()) {
                return {
                    error: 'email_delivery_unavailable',
                    errorDescription: 'Email delivery is not configured.',
                };
            }
        },
        additionalFields: {
            role: {
                type: 'string',
                required: false,
                defaultValue: 'USER',
                input: false,
            },
            isActive: {
                type: 'boolean',
                required: false,
                defaultValue: true,
                input: false,
            },
        },
    },
    session: {
        expiresIn: 60 * 60 * 24 * 14,
        updateAge: 60 * 60 * 24,
        cookieCache: { enabled: false },
    },
    databaseHooks: {
        session: {
            create: {
                before: async (session) => {
                    const user = await prisma.user.findUnique({
                        where: { id: session.userId },
                        select: { isActive: true },
                    });
                    return user?.isActive ?? false;
                },
            },
        },
    },
    advanced: {
        useSecureCookies: isProduction,
        defaultCookieAttributes: {
            httpOnly: true,
            sameSite: 'lax',
            secure: isProduction,
        },
    },
});
//# sourceMappingURL=auth.js.map