export const userRoles = ['USER', 'EDITOR', 'ADMIN'] as const;
export type UserRole = (typeof userRoles)[number];

export function isUserRole(role: unknown): role is UserRole {
  return typeof role === 'string' && userRoles.some((validRole) => validRole === role);
}

export function canAccessRole(role: unknown, allowedRoles: readonly UserRole[]) {
  return isUserRole(role) && allowedRoles.includes(role);
}
