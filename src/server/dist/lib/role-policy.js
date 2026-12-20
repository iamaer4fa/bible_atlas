export const userRoles = ['USER', 'EDITOR', 'ADMIN'];
export function isUserRole(role) {
    return typeof role === 'string' && userRoles.some((validRole) => validRole === role);
}
export function canAccessRole(role, allowedRoles) {
    return isUserRole(role) && allowedRoles.includes(role);
}
//# sourceMappingURL=role-policy.js.map