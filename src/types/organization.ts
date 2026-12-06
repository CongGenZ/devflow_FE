export type OrganizationStatus = 'ACTIVE' | 'SUSPENDED';

export type OrganizationRole = 'OWNER' | 'ADMIN' | 'MEMBER';

export type MembershipStatus = 'ACTIVE' | 'INVITED' | 'SUSPENDED' | 'REMOVED';

export interface Organization {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  logoUrl: string | null;
  ownerId: string;
  ownerName: string;
  status: OrganizationStatus;
  memberCount: number;
  teamCount: number;
  activeProjectCount: number;
  /** Role of the signed-in user in this organization (null if not a member). */
  currentUserRole: OrganizationRole | null;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface OrganizationMember {
  organizationId: string;
  userId: string;
  username: string;
  email: string;
  fullName: string;
  avatarUrl: string | null;
  role: OrganizationRole;
  status: MembershipStatus;
  joinedAt: string;
}

export interface CreateOrganizationInput {
  name: string;
  slug?: string;
  description?: string;
  logoUrl?: string;
}

export interface UpdateOrganizationInput {
  name: string;
  description?: string;
  logoUrl?: string;
  status?: OrganizationStatus;
}

export interface AddOrganizationMemberInput {
  email: string;
  role: OrganizationRole;
}

export interface UpdateOrganizationMemberInput {
  role?: OrganizationRole;
  status?: MembershipStatus;
}

