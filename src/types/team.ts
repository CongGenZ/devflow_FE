import type { MembershipStatus } from './organization';

export type TeamRole = 'TEAM_LEAD' | 'MEMBER';

export type TeamStatus = 'ACTIVE' | 'ON_HOLD' | 'ARCHIVED';

export interface TeamMemberPreview {
  userId: string;
  fullName: string;
  avatarUrl: string | null;
  role: TeamRole;
}

export interface Team {
  id: string;
  organizationId: string;
  organizationName: string;
  name: string;
  description: string | null;
  leaderId: string | null;
  leaderName: string | null;
  leaderAvatarUrl: string | null;
  memberCount: number;
  status: TeamStatus;
  membersPreview: TeamMemberPreview[];
  /** Role of the signed-in user in this team (null if not a member). */
  currentUserRole: TeamRole | null;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface TeamMember {
  teamId: string;
  userId: string;
  username: string;
  email: string;
  fullName: string;
  avatarUrl: string | null;
  role: TeamRole;
  status: MembershipStatus;
  joinedAt: string;
}

export interface CreateTeamInput {
  organizationId: string;
  name: string;
  description?: string;
  leaderId?: string;
}

export interface UpdateTeamInput {
  name: string;
  description?: string;
  status?: TeamStatus;
  leaderId?: string | null;
}

export interface AddTeamMemberInput {
  userId: string;
  role: TeamRole;
}

export interface UpdateTeamMemberInput {
  role?: TeamRole;
  status?: MembershipStatus;
}

