// SUPER_ADMIN sits above ADMIN, so anything an admin may do, a super admin may do.
export const isAdminRole = (role?: string | null): boolean =>
  role === 'ADMIN' || role === 'SUPER_ADMIN';
