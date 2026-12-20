import { hashPassword } from './password.js';
export declare const auth: import("better-auth").Auth<{
    appName: string;
    baseURL: string;
    secret: string;
    database: (options: import("better-auth").BetterAuthOptions) => import("better-auth").DBAdapter<import("better-auth").BetterAuthOptions>;
    trustedOrigins: string[];
    telemetry: {
        enabled: false;
    };
    rateLimit: {
        enabled: true;
        window: number;
        max: number;
        customRules: {
            '/sign-in/email': {
                window: number;
                max: number;
            };
            '/sign-up/email': {
                window: number;
                max: number;
            };
            '/request-password-reset': {
                window: number;
                max: number;
            };
        };
    };
    emailAndPassword: {
        enabled: true;
        minPasswordLength: number;
        maxPasswordLength: number;
        requireEmailVerification: true;
        revokeSessionsOnPasswordReset: true;
        resetPasswordTokenExpiresIn: number;
        customSyntheticUser: ({ coreFields, additionalFields, id }: {
            coreFields: {
                name: string;
                email: string;
                emailVerified: boolean;
                image: string | null;
                createdAt: Date;
                updatedAt: Date;
            };
            additionalFields: Record<string, unknown>;
            id: string;
        }) => {
            id: string;
            name: string;
            email: string;
            emailVerified: boolean;
            image: string | null;
            createdAt: Date;
            updatedAt: Date;
        };
        password: {
            hash: typeof hashPassword;
            verify: ({ hash, password }: {
                hash: string;
                password: string;
            }) => Promise<boolean>;
        };
        sendResetPassword: ({ user, url }: {
            user: import("better-auth").User;
            url: string;
            token: string;
        }) => Promise<void>;
    };
    emailVerification: {
        sendOnSignUp: true;
        sendOnSignIn: true;
        expiresIn: number;
        autoSignInAfterVerification: false;
        sendVerificationEmail: ({ user, url }: {
            user: import("better-auth").User;
            url: string;
            token: string;
        }) => Promise<void>;
    };
    user: {
        validateUserInfo: ({ source }: {
            user: Partial<import("better-auth").User> & Record<string, unknown>;
            source: import("better-auth").ValidateUserInfoSource;
        }) => Promise<{
            error: string;
            errorDescription: string;
        } | undefined>;
        additionalFields: {
            role: {
                type: "string";
                required: false;
                defaultValue: string;
                input: false;
            };
            isActive: {
                type: "boolean";
                required: false;
                defaultValue: true;
                input: false;
            };
        };
    };
    session: {
        expiresIn: number;
        updateAge: number;
        cookieCache: {
            enabled: false;
        };
    };
    databaseHooks: {
        session: {
            create: {
                before: (session: {
                    id: string;
                    createdAt: Date;
                    updatedAt: Date;
                    userId: string;
                    expiresAt: Date;
                    token: string;
                    ipAddress?: string | null | undefined;
                    userAgent?: string | null | undefined;
                } & Record<string, unknown>) => Promise<boolean>;
            };
        };
    };
    advanced: {
        useSecureCookies: boolean;
        defaultCookieAttributes: {
            httpOnly: true;
            sameSite: "lax";
            secure: boolean;
        };
    };
}>;
//# sourceMappingURL=auth.d.ts.map