export declare function isAuthenticationEmailConfigured(): boolean;
export declare function sendAuthenticationEmail({ to, subject, purpose, url, }: {
    to: string;
    subject: string;
    purpose: string;
    url: string;
}): Promise<void>;
export declare function queueAuthenticationEmail(message: Parameters<typeof sendAuthenticationEmail>[0]): Promise<void>;
//# sourceMappingURL=auth-email.d.ts.map