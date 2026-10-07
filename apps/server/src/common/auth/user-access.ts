export const USER_ACCESS_INCLUDE = {
  employer: { select: { archivedAt: true } },
  ownedCompanies: { select: { archivedAt: true } },
} as const;

export const USER_ACCESS_SELECT = {
  deletedAt: true,
  ...USER_ACCESS_INCLUDE,
} as const;

export interface UserAccessState {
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

  return user.ownedCompanies.some((company) => company.archivedAt);
}
