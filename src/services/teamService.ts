import type { ApiResponse, PageResponse } from '@/types/common';
import type {
  AddTeamMemberInput,
  CreateTeamInput,
  Team,
  TeamMember,
  TeamStatus,
  UpdateTeamInput,
  UpdateTeamMemberInput,
} from '@/types/team';
import { API_CONFIG, ENDPOINTS } from './apiConfig';
import { httpClient, unwrapApiResponse } from './httpClient';
import { getCurrentUserId, safe } from './serviceUtils';

export interface ListTeamsParams {
  organizationId?: string;
  keyword?: string;
  status?: TeamStatus | 'ALL';
  page?: number;
  size?: number;
  sortField?: keyof Team;
  sortDirection?: 'asc' | 'desc';
}

/** Raw payload returned by the backend (TeamResponse). */
type TeamDto = Pick<
  Team,
  'id' | 'organizationId' | 'name' | 'description' | 'createdBy' | 'createdAt' | 'updatedAt'
>;

interface OrganizationRef {
  id: string;
  name: string;
}

const SORTABLE_FIELDS = new Set<keyof Team>(['name', 'createdAt', 'updatedAt']);
const PREVIEW_LIMIT = 5;

async function fetchOrganizationTeams(
  organizationId: string,
  params: { keyword?: string; page: number; size: number; sort: string },
): Promise<PageResponse<TeamDto>> {
  const response = await httpClient.get<ApiResponse<PageResponse<TeamDto>>>(
    ENDPOINTS.ORGANIZATIONS.TEAMS(organizationId),
    { params },
  );
  return unwrapApiResponse(response);
}

async function fetchTeamMembers(teamId: string): Promise<TeamMember[]> {
  const response = await httpClient.get<ApiResponse<PageResponse<TeamMember>>>(
    ENDPOINTS.TEAMS.MEMBERS(teamId),
    { params: { size: 100 } },
  );
  return unwrapApiResponse(response).content;
}

async function fetchOrganizationName(organizationId: string): Promise<string> {
  const response = await httpClient.get<ApiResponse<OrganizationRef>>(
    ENDPOINTS.ORGANIZATIONS.BY_ID(organizationId),
  );
  return unwrapApiResponse(response).name;
}

/** Fill in fields the backend does not return (organization name, leader, member counts). */
async function enrichTeam(dto: TeamDto, organizationName?: string): Promise<Team> {
  const [members, orgName] = await Promise.all([
    safe(fetchTeamMembers(dto.id), [] as TeamMember[]),
    organizationName !== undefined
      ? Promise.resolve(organizationName)
      : safe(fetchOrganizationName(dto.organizationId), '—'),
  ]);

  const active = members.filter((m) => m.status !== 'REMOVED');
  const leader = active.find((m) => m.role === 'TEAM_LEAD') ?? null;
  const currentUserId = getCurrentUserId();
  const me = active.find((m) => m.userId === currentUserId && m.status === 'ACTIVE');

  return {
    ...dto,
    organizationName: orgName,
    leaderId: leader?.userId ?? null,
    leaderName: leader?.fullName ?? null,
    leaderAvatarUrl: leader?.avatarUrl ?? null,
    memberCount: active.length,
    // Backend has no team lifecycle status yet.
    status: 'ACTIVE',
    membersPreview: active.slice(0, PREVIEW_LIMIT).map((m) => ({
      userId: m.userId,
      fullName: m.fullName,
      avatarUrl: m.avatarUrl,
      role: m.role,
    })),
    currentUserRole: me?.role ?? null,
  };
}

function sortTeams(items: Team[], sortField: keyof Team, sortDirection: 'asc' | 'desc'): Team[] {
  return [...items].sort((a, b) => {
    const aVal = a[sortField];
    const bVal = b[sortField];
    if (typeof aVal === 'number' && typeof bVal === 'number') {
      return sortDirection === 'asc' ? aVal - bVal : bVal - aVal;
    }
    const cmp = String(aVal ?? '').localeCompare(String(bVal ?? ''), 'vi');
    return sortDirection === 'asc' ? cmp : -cmp;
  });
}

function paginate(items: Team[], page: number, size: number): PageResponse<Team> {
  const totalElements = items.length;
  const totalPages = Math.max(1, Math.ceil(totalElements / size));
  const safePage = Math.min(Math.max(0, page), totalPages - 1);
  return {
    content: items.slice(safePage * size, safePage * size + size),
    page: safePage,
    size,
    totalElements,
    totalPages,
    first: safePage === 0,
    last: safePage >= totalPages - 1,
  };
}

export const teamService = {
  async listTeams(params: ListTeamsParams = {}): Promise<PageResponse<Team>> {
    const {
      organizationId,
      keyword = '',
      status = 'ALL',
      page = 0,
      size = 10,
      sortField = 'createdAt',
      sortDirection = 'desc',
    } = params;
    const serverSortable = SORTABLE_FIELDS.has(sortField);
    const sort = `${String(serverSortable ? sortField : 'createdAt')},${sortDirection}`;
    const trimmedKeyword = keyword.trim() || undefined;

    if (organizationId && serverSortable && status === 'ALL') {
      const [raw, orgName] = await Promise.all([
        fetchOrganizationTeams(organizationId, { keyword: trimmedKeyword, page, size, sort }),
        safe(fetchOrganizationName(organizationId), '—'),
      ]);
      const content = await Promise.all(raw.content.map((t) => enrichTeam(t, orgName)));
      return { ...raw, content };
    }

    // Aggregate client-side: across all organizations (backend only lists teams per org),
    // or when sorting/filtering on derived fields.
    let orgs: OrganizationRef[];
    if (organizationId) {
      orgs = [{ id: organizationId, name: await safe(fetchOrganizationName(organizationId), '—') }];
    } else {
      const response = await httpClient.get<ApiResponse<PageResponse<OrganizationRef>>>(
        ENDPOINTS.ORGANIZATIONS.ROOT,
        { params: { page: 0, size: API_CONFIG.MAX_PAGE_SIZE } },
      );
      orgs = unwrapApiResponse(response).content;
    }

    const perOrg = await Promise.all(
      orgs.map(async (org) => {
        const raw = await safe(
          fetchOrganizationTeams(org.id, {
            keyword: trimmedKeyword,
            page: 0,
            size: API_CONFIG.MAX_PAGE_SIZE,
            sort,
          }),
          null,
        );
        return Promise.all((raw?.content ?? []).map((t) => enrichTeam(t, org.name)));
      }),
    );

    const all = perOrg.flat();
    const filtered = status === 'ALL' ? all : all.filter((t) => t.status === status);
    return paginate(sortTeams(filtered, sortField, sortDirection), page, size);
  },

  async getTeamById(id: string): Promise<Team> {
    const response = await httpClient.get<ApiResponse<TeamDto>>(ENDPOINTS.TEAMS.BY_ID(id));
    return enrichTeam(unwrapApiResponse(response));
  },

  async createTeam(input: CreateTeamInput): Promise<Team> {
    const response = await httpClient.post<ApiResponse<TeamDto>>(
      ENDPOINTS.ORGANIZATIONS.TEAMS(input.organizationId),
      { name: input.name, description: input.description },
    );
    return enrichTeam(unwrapApiResponse(response));
  },

  async updateTeam(id: string, input: UpdateTeamInput): Promise<Team> {
    const response = await httpClient.patch<ApiResponse<TeamDto>>(ENDPOINTS.TEAMS.BY_ID(id), {
      name: input.name,
      description: input.description,
    });
    return enrichTeam(unwrapApiResponse(response));
  },

  async deleteTeam(id: string): Promise<void> {
    await httpClient.delete(ENDPOINTS.TEAMS.BY_ID(id));
  },

  async listTeamMembers(teamId: string): Promise<TeamMember[]> {
    const members = await fetchTeamMembers(teamId);
    return members.filter((m) => m.status !== 'REMOVED');
  },

  async addTeamMember(teamId: string, input: AddTeamMemberInput): Promise<TeamMember> {
    const response = await httpClient.post<ApiResponse<TeamMember>>(
      ENDPOINTS.TEAMS.MEMBERS(teamId),
      input,
    );
    return unwrapApiResponse(response);
  },

  async updateTeamMember(
    teamId: string,
    userId: string,
    input: UpdateTeamMemberInput,
  ): Promise<TeamMember> {
    const response = await httpClient.patch<ApiResponse<TeamMember>>(
      ENDPOINTS.TEAMS.MEMBER_BY_USER(teamId, userId),
      input,
    );
    return unwrapApiResponse(response);
  },

  async removeTeamMember(teamId: string, userId: string): Promise<void> {
    await httpClient.delete(ENDPOINTS.TEAMS.MEMBER_BY_USER(teamId, userId));
  },
};
