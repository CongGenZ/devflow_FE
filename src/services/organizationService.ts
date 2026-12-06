import type { ApiResponse, PageResponse } from '@/types/common';
import type {
  AddOrganizationMemberInput,
  CreateOrganizationInput,
  MembershipStatus,
  Organization,
  OrganizationMember,
  OrganizationStatus,
  UpdateOrganizationInput,
  UpdateOrganizationMemberInput,
} from '@/types/organization';
import { ENDPOINTS } from './apiConfig';
import { httpClient, unwrapApiResponse } from './httpClient';
import { getCurrentUserId, omitBlank, safe } from './serviceUtils';

export interface ListOrganizationsParams {
  keyword?: string;
  status?: OrganizationStatus | 'ALL';
  page?: number;
  size?: number;
  sortField?: keyof Organization;
  sortDirection?: 'asc' | 'desc';
}

/** Raw payload returned by the backend (OrganizationResponse). */
type OrganizationDto = Omit<
  Organization,
  'ownerName' | 'memberCount' | 'teamCount' | 'activeProjectCount' | 'currentUserRole'
>;

// Fields the backend can sort on (derived fields are computed client-side).
const SORTABLE_FIELDS = new Set<keyof Organization>(['name', 'slug', 'status', 'createdAt', 'updatedAt']);

async function fetchMembersPage(
  organizationId: string,
  params: Record<string, unknown>,
): Promise<PageResponse<OrganizationMember>> {
  const response = await httpClient.get<ApiResponse<PageResponse<OrganizationMember>>>(
    ENDPOINTS.ORGANIZATIONS.MEMBERS(organizationId),
    { params },
  );
  return unwrapApiResponse(response);
}

/** Fill in fields the backend does not return (owner name, member/team counts). */
async function enrichOrganization(dto: OrganizationDto): Promise<Organization> {
  const [membersPage, teamTotal] = await Promise.all([
    safe(fetchMembersPage(dto.id, { size: 100 }), null),
    safe(
      httpClient
        .get<ApiResponse<PageResponse<unknown>>>(ENDPOINTS.ORGANIZATIONS.TEAMS(dto.id), {
          params: { size: 1 },
        })
        .then((res) => unwrapApiResponse(res).totalElements),
      0,
    ),
  ]);

  const members = membersPage?.content ?? [];
  const currentUserId = getCurrentUserId();
  const me = members.find((m) => m.userId === currentUserId && m.status === 'ACTIVE');
  const owner =
    members.find((m) => m.userId === dto.ownerId) ?? members.find((m) => m.role === 'OWNER');

  return {
    ...dto,
    ownerName: owner?.fullName ?? '—',
    memberCount: membersPage?.totalElements ?? 0,
    teamCount: teamTotal,
    activeProjectCount: 0,
    currentUserRole: me?.role ?? null,
  };
}

function sortLocally(items: Organization[], field: keyof Organization, dir: 'asc' | 'desc') {
  return [...items].sort((a, b) => {
    const aVal = a[field];
    const bVal = b[field];
    if (typeof aVal === 'number' && typeof bVal === 'number') {
      return dir === 'asc' ? aVal - bVal : bVal - aVal;
    }
    const cmp = String(aVal ?? '').localeCompare(String(bVal ?? ''), 'vi');
    return dir === 'asc' ? cmp : -cmp;
  });
}

export const organizationService = {
  async listOrganizations(params: ListOrganizationsParams = {}): Promise<PageResponse<Organization>> {
    const {
      keyword = '',
      status = 'ALL',
      page = 0,
      size = 10,
      sortField = 'createdAt',
      sortDirection = 'desc',
    } = params;

    const serverSort = SORTABLE_FIELDS.has(sortField) ? sortField : 'createdAt';
    const response = await httpClient.get<ApiResponse<PageResponse<OrganizationDto>>>(
      ENDPOINTS.ORGANIZATIONS.ROOT,
      {
        params: {
          keyword: keyword.trim() || undefined,
          page,
          size,
          sort: `${String(serverSort)},${sortDirection}`,
        },
      },
    );
    const raw = unwrapApiResponse(response);

    let content = await Promise.all(raw.content.map(enrichOrganization));
    if (status !== 'ALL') {
      content = content.filter((org) => org.status === status);
    }
    if (!SORTABLE_FIELDS.has(sortField)) {
      content = sortLocally(content, sortField, sortDirection);
    }

    return { ...raw, content };
  },

  async getOrganizationById(id: string): Promise<Organization> {
    const response = await httpClient.get<ApiResponse<OrganizationDto>>(ENDPOINTS.ORGANIZATIONS.BY_ID(id));
    return enrichOrganization(unwrapApiResponse(response));
  },

  async createOrganization(input: CreateOrganizationInput): Promise<Organization> {
    const response = await httpClient.post<ApiResponse<OrganizationDto>>(
      ENDPOINTS.ORGANIZATIONS.ROOT,
      omitBlank(input),
    );
    return enrichOrganization(unwrapApiResponse(response));
  },

  async updateOrganization(id: string, input: UpdateOrganizationInput): Promise<Organization> {
    const response = await httpClient.patch<ApiResponse<OrganizationDto>>(
      ENDPOINTS.ORGANIZATIONS.BY_ID(id),
      input,
    );
    return enrichOrganization(unwrapApiResponse(response));
  },

  async deleteOrganization(id: string): Promise<void> {
    await httpClient.delete(ENDPOINTS.ORGANIZATIONS.BY_ID(id));
  },

  async listMembers(
    organizationId: string,
    status?: MembershipStatus | 'ALL',
  ): Promise<OrganizationMember[]> {
    const page = await fetchMembersPage(organizationId, {
      status: status && status !== 'ALL' ? status : undefined,
      size: 100,
    });
    return page.content;
  },

  async addMember(
    organizationId: string,
    input: AddOrganizationMemberInput,
  ): Promise<OrganizationMember> {
    const response = await httpClient.post<ApiResponse<OrganizationMember>>(
      ENDPOINTS.ORGANIZATIONS.MEMBERS(organizationId),
      input,
    );
    return unwrapApiResponse(response);
  },

  async updateMember(
    organizationId: string,
    userId: string,
    input: UpdateOrganizationMemberInput,
  ): Promise<OrganizationMember> {
    const response = await httpClient.patch<ApiResponse<OrganizationMember>>(
      ENDPOINTS.ORGANIZATIONS.MEMBER_BY_USER(organizationId, userId),
      input,
    );
    return unwrapApiResponse(response);
  },

  async removeMember(organizationId: string, userId: string): Promise<void> {
    await httpClient.delete(ENDPOINTS.ORGANIZATIONS.MEMBER_BY_USER(organizationId, userId));
  },
};
