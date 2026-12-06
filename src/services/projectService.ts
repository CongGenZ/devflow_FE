import type { PageResponse, SortDirection } from '@/types/common';
import type { Project, ProjectInput, ProjectSortField, ProjectStatus, ProjectSummary } from '@/types/project';
import { paginate } from '@/utils/paginate';
import { normalizeText } from '@/utils/task';
import { directoryService, rememberPeople, rememberTeam } from './directoryService';
import { ApiClientError } from './httpClient';
import { blobStore } from './mock/blobStore';
import {
  canView,
  computeStats,
  currentUser,
  findPerson,
  logActivity,
  mutate,
  newId,
  query,
  requireCapability,
  requireVisibleProject,
  roleOf,
  type MockDatabase,
} from './mock/mockDb';

export interface ListProjectsParams {
  keyword?: string;
  status?: ProjectStatus | 'ALL';
  managerId?: string;
  teamId?: string;
  organizationId?: string;
  sortField?: ProjectSortField;
  sortDirection?: SortDirection;
  page?: number;
  size?: number;
}

export interface ProjectListResult extends PageResponse<ProjectSummary> {
  /** Filter choices drawn from every project the user can see, not just this page. */
  managers: Array<{ id: string; name: string }>;
  teams: Array<{ id: string; name: string }>;
}

export interface ProjectService {
  list(params?: ListProjectsParams): Promise<ProjectListResult>;
  getById(id: string): Promise<ProjectSummary>;
  create(input: ProjectInput): Promise<ProjectSummary>;
  update(id: string, input: ProjectInput): Promise<ProjectSummary>;
  setStatus(id: string, status: ProjectStatus): Promise<void>;
  remove(id: string): Promise<void>;
  isCodeTaken(code: string, excludeId?: string): Promise<boolean>;
}

function toSummary(db: MockDatabase, project: Project): ProjectSummary {
  const stats = computeStats(db.tasks.filter((t) => t.projectId === project.id));
  const countable = stats.total - stats.cancelled;
  return {
    ...project,
    manager: findPerson(db, project.managerId),
    team: db.teams.find((t) => t.id === project.teamId) ?? null,
    members: db.members.filter((m) => m.projectId === project.id).flatMap((m) => findPerson(db, m.userId) ?? []),
    stats,
    progress: countable === 0 ? 0 : Math.round((stats.done / countable) * 100),
    currentUserRole: roleOf(db, project.id, currentUser().id),
  };
}

function assertValid(db: MockDatabase, input: ProjectInput, excludeId?: string): void {
  if (!input.name.trim() || !input.code.trim()) {
    throw new ApiClientError('Tên và mã dự án là bắt buộc.', 400, 'VALIDATION');
  }
  if (db.projects.some((p) => p.id !== excludeId && p.code === input.code)) {
    throw new ApiClientError(`Mã dự án ${input.code} đã được sử dụng.`, 409, 'PROJECT_CODE_TAKEN');
  }
  if (input.startDate && input.endDate && input.endDate < input.startDate) {
    throw new ApiClientError('Ngày kết thúc không được trước ngày bắt đầu.', 400, 'VALIDATION');
  }
}

function ensureManagerIsMember(db: MockDatabase, projectId: string, userId: string): void {
  if (!roleOf(db, projectId, userId)) {
    db.members.push({ projectId, userId, role: 'PROJECT_MANAGER', joinedAt: new Date().toISOString() });
  }
}

const FIELD_LABELS: Record<keyof ProjectInput, string> = {
  name: 'tên',
  code: 'mã',
  description: 'mô tả',
  managerId: 'người quản lý',
  teamId: 'nhóm thực hiện',
  startDate: 'ngày bắt đầu',
  endDate: 'ngày kết thúc',
  status: 'trạng thái',
  visibility: 'quyền riêng tư',
};

export const projectService: ProjectService = {
  list(params = {}) {
    const {
      keyword = '',
      status = 'ALL',
      managerId = 'ALL',
      teamId = 'ALL',
      organizationId = 'ALL',
      sortField = 'updatedAt',
      sortDirection = 'desc',
      page = 0,
      size = 10,
    } = params;
    return query((db) => {
      const visible = db.projects.filter((p) => canView(db, p)).map((p) => toSummary(db, p));
      const needle = normalizeText(keyword);
      const filtered = visible.filter((p) => {
        // Sample teams have no organization, so their projects stay visible in every workspace.
        if (organizationId !== 'ALL' && p.team?.organizationId && p.team.organizationId !== organizationId) return false;
        if (needle && !normalizeText(`${p.name} ${p.code}`).includes(needle)) return false;
        // The default view hides archived projects; choose that status to see them.
        if (status === 'ALL' ? p.status === 'ARCHIVED' : p.status !== status) return false;
        if (managerId !== 'ALL' && p.managerId !== managerId) return false;
        return teamId === 'ALL' || p.teamId === teamId;
      });
      filtered.sort((a, b) => {
        const result =
          sortField === 'progress'
            ? a.progress - b.progress
            : String(a[sortField] ?? '').localeCompare(String(b[sortField] ?? ''), 'vi');
        return sortDirection === 'asc' ? result : -result;
      });
      const unique = (entries: Array<[string, string]>) =>
        [...new Map(entries)].map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name, 'vi'));
      return {
        ...paginate(filtered, page, size),
        managers: unique(visible.flatMap((p) => (p.manager ? [[p.manager.id, p.manager.fullName] as [string, string]] : []))),
        teams: unique(visible.flatMap((p) => (p.team ? [[p.team.id, p.team.name] as [string, string]] : []))),
      };
    });
  },

  getById(id) {
    return query((db) => toSummary(db, requireVisibleProject(db, id)));
  },

  async create(input) {
    const directory = await directoryService.getDirectory();
    return mutate((db) => {
      assertValid(db, input);
      const me = currentUser();
      const now = new Date().toISOString();
      const project: Project = { ...input, id: newId('prj'), createdAt: now, updatedAt: now };
      rememberPeople(db, directory, [me.id, input.managerId]);
      rememberTeam(db, directory, input.teamId);
      db.projects.push(project);
      db.sequences[project.id] = 0;
      db.members.push({ projectId: project.id, userId: me.id, role: 'PROJECT_ADMIN', joinedAt: now });
      ensureManagerIsMember(db, project.id, input.managerId);
      logActivity(db, project.id, 'PROJECT_CREATED', { subject: project.name });
      return toSummary(db, project);
    });
  },

  async update(id, input) {
    const directory = await directoryService.getDirectory();
    return mutate((db) => {
      const project = requireCapability(db, id, 'manage');
      assertValid(db, input, id);
      const changed = (Object.keys(FIELD_LABELS) as Array<keyof ProjectInput>).filter((key) => project[key] !== input[key]);
      if (changed.length === 0) return toSummary(db, project);
      rememberPeople(db, directory, [input.managerId]);
      rememberTeam(db, directory, input.teamId);
      Object.assign(project, input);
      ensureManagerIsMember(db, id, input.managerId);
      logActivity(db, id, 'PROJECT_UPDATED', {
        subject: project.name,
        to: `cập nhật ${changed.map((k) => FIELD_LABELS[k]).join(', ')} của`,
      });
      return toSummary(db, project);
    });
  },

  setStatus(id, status) {
    return mutate((db) => {
      const project = requireCapability(db, id, 'manage');
      project.status = status;
      logActivity(db, id, 'PROJECT_UPDATED', {
        subject: project.name,
        to: status === 'ARCHIVED' ? 'lưu trữ' : 'khôi phục',
      });
    });
  },

  async remove(id) {
    const fileIds = await mutate((db) => {
      requireCapability(db, id, 'administer');
      const taskIds = new Set(db.tasks.filter((t) => t.projectId === id).map((t) => t.id));
      const files = db.attachments.filter((a) => taskIds.has(a.taskId)).map((a) => a.id);
      db.projects = db.projects.filter((p) => p.id !== id);
      db.members = db.members.filter((m) => m.projectId !== id);
      db.tasks = db.tasks.filter((t) => t.projectId !== id);
      db.comments = db.comments.filter((c) => !taskIds.has(c.taskId));
      db.attachments = db.attachments.filter((a) => !taskIds.has(a.taskId));
      db.activities = db.activities.filter((a) => a.projectId !== id);
      delete db.sequences[id];
      return files;
    });
    await Promise.allSettled(fileIds.map((fileId) => blobStore.remove(fileId)));
  },

  isCodeTaken(code, excludeId) {
    return query((db) => db.projects.some((p) => p.id !== excludeId && p.code === code));
  },
};
