export declare const userRoles: readonly ["USER", "EDITOR", "ADMIN"];
export type UserRole = (typeof userRoles)[number];
export declare function isUserRole(role: unknown): role is UserRole;
export declare function canAccessRole(role: unknown, allowedRoles: readonly UserRole[]): boolean;
//# sourceMappingURL=role-policy.d.ts.map