import { useCallback, useMemo } from 'react';
import { ADMIN_ONLY_PATHS } from '@/routes/routes';
import type { OrganizationRole } from '@/types/organization';
import type { TeamRole } from '@/types/team';
import { useAppContext } from './useAppContext';

/**
 * Mirrors the backend authorization rules (Phase 1):
 * - Platform ADMIN: everything, including user management and organization status.
 * - Organization OWNER: full control of the organization; only OWNER grants/revokes ADMIN and deletes.
 * - Organization ADMIN: edit organization, manage MEMBERs, create/delete teams, assign TEAM_LEAD.
 * - TEAM_LEAD: edit own team and add/remove MEMBERs of that team.
 * - Everyone else: read-only access to organizations/teams they belong to.
 * The backend remains the source of truth; this only decides what the UI offers.
 */
export function usePermissions() {
  const { currentUser, workspaceOptions } = useAppContext();
  const isPlatformAdmin = currentUser?.role === 'ADMIN';

  /** Signed-in user's role in an organization, from the cached workspace list. */
  const orgRoleOf = useCallback(
    (organizationId: string | undefined): OrganizationRole | null =>
      workspaceOptions.find((o) => o.id === organizationId)?.currentUserRole ?? null,
    [workspaceOptions],
  );

  return useMemo(() => {
    const hasOrgAdminRights = (orgRole: OrganizationRole | null) =>
      isPlatformAdmin || orgRole === 'OWNER' || orgRole === 'ADMIN';
    const hasOrgOwnerRights = (orgRole: OrganizationRole | null) =>
      isPlatformAdmin || orgRole === 'OWNER';
    const isTeamLead = (teamRole: TeamRole | null) => teamRole === 'TEAM_LEAD';

    return {
      isPlatformAdmin,
      orgRoleOf,

      // Platform-level modules
      /** Whether the user may open a route (admin-only modules are listed in ADMIN_ONLY_PATHS). */
      canAccessPath: (path: string) => isPlatformAdmin || !ADMIN_ONLY_PATHS.includes(path),
      canManageUsers: isPlatformAdmin,
      canManageRbac: isPlatformAdmin,

      // Organization
      canCreateOrganization: Boolean(currentUser),
      canEditOrganization: hasOrgAdminRights,
      canDeleteOrganization: hasOrgOwnerRights,
      canChangeOrganizationStatus: isPlatformAdmin,
      canAddOrgMember: hasOrgAdminRights,
      /** Change role or remove a member. Touching an ADMIN needs owner rights; OWNER is immutable. */
      canManageOrgMember: (orgRole: OrganizationRole | null, targetRole: OrganizationRole) => {
        if (targetRole === 'OWNER') return false;
        if (targetRole === 'ADMIN') return hasOrgOwnerRights(orgRole);
        return hasOrgAdminRights(orgRole);
      },
      canGrantOrgAdmin: hasOrgOwnerRights,

      // Team
      canCreateTeam: hasOrgAdminRights,
      canDeleteTeam: hasOrgAdminRights,
      canEditTeam: (orgRole: OrganizationRole | null, teamRole: TeamRole | null) =>
        hasOrgAdminRights(orgRole) || isTeamLead(teamRole),
      canAddTeamMember: (orgRole: OrganizationRole | null, teamRole: TeamRole | null) =>
        hasOrgAdminRights(orgRole) || isTeamLead(teamRole),
      /** TEAM_LEAD may only remove plain MEMBERs; assigning/removing TEAM_LEAD needs org admin rights. */
      canRemoveTeamMember: (
        orgRole: OrganizationRole | null,
        teamRole: TeamRole | null,
        targetRole: TeamRole,
      ) => hasOrgAdminRights(orgRole) || (isTeamLead(teamRole) && targetRole === 'MEMBER'),
      canAssignTeamLead: hasOrgAdminRights,
    };
  }, [currentUser, isPlatformAdmin, orgRoleOf]);
}
