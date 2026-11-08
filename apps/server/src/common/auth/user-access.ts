export const USER_ACCESS_INCLUDE = {
  employer: { select: { id: true, name: true, archivedAt: true } },
  ownedCompanies: { select: { archivedAt: true } },
} as const;

export const USER_ACCESS_SELECT = {
  email: true,
  role: true,
  deletedAt: true,
  ...USER_ACCESS_INCLUDE,
} as const;

export interface UserAccessState {
  email?: string;
  role?: string;
  deletedAt: Date | null;
  employer: { archivedAt: Date | null } | null;
  ownedCompanies: { archivedAt: Date | null }[];
}

export function isUserInactive(user: UserAccessState | null): boolean {
  if (!user || user.deletedAt) {
    return true;
  }

  if (user.employer?.archivedAt) {
    return true;
  }

  return (user.ownedCompanies ?? []).some((company) => company.archivedAt);
}
