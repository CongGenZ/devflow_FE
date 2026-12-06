export type ProjectStatus = 'PLANNING' | 'ACTIVE' | 'ON_HOLD' | 'COMPLETED' | 'ARCHIVED';

export type ProjectVisibility = 'PRIVATE' | 'TEAM' | 'ORGANIZATION';

export type ProjectRole = 'PROJECT_ADMIN' | 'PROJECT_MANAGER' | 'DEVELOPER' | 'TESTER' | 'VIEWER';

export interface Person {
  id: string;
  fullName: string;
  email: string;
  avatarUrl: string | null;
  /** Primary team, shown in member lists. */
  teamName: string | null;
}

export interface TeamRef {
  id: string;
  name: string;
  /** Null for sample teams that do not belong to a backend organization. */
  organizationId: string | null;
}

export interface Project {
  id: string;
  name: string;
  code: string;
  description: string;
  status: ProjectStatus;
  visibility: ProjectVisibility;
  managerId: string;
  teamId: string | null;
  /** Calendar dates, YYYY-MM-DD. */
  startDate: string | null;
  endDate: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface TaskStats {
  total: number;
  backlog: number;
  todo: number;
  inProgress: number;
  inReview: number;
  done: number;
  cancelled: number;
  overdue: number;
}

export interface ProjectSummary extends Project {
  manager: Person | null;
  team: TeamRef | null;
  members: Person[];
  stats: TaskStats;
  /** Done tasks over non-cancelled tasks, 0-100. */
  progress: number;
  /** Role of the signed-in user, null when not a member. */
  currentUserRole: ProjectRole | null;
}

export interface ProjectInput {
  name: string;
  code: string;
  description: string;
  managerId: string;
  teamId: string | null;
  startDate: string | null;
  endDate: string | null;
  status: ProjectStatus;
  visibility: ProjectVisibility;
}

export type ProjectSortField = 'name' | 'createdAt' | 'updatedAt' | 'startDate' | 'endDate' | 'progress';

export interface ProjectMember {
  projectId: string;
  userId: string;
  role: ProjectRole;
  joinedAt: string;
  person: Person;
  openTaskCount: number;
}
