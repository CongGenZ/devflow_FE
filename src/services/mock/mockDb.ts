import type { ActivityRecord, ProjectActivityType } from '@/types/activity';
import type { Person, Project, ProjectRole, TaskStats, TeamRef } from '@/types/project';
import type { AttachmentRecord, CommentRecord, TaskRecord } from '@/types/task';
import type { User } from '@/types/user';
import { roleAllows, type ProjectCapability } from '@/utils/projectAccess';
import { isOverdue } from '@/utils/task';
import { STORAGE_KEYS } from '../apiConfig';
import { changeBus } from '../changeBus';
import { ApiClientError } from '../httpClient';
import { createSeed } from './seed';

/** Browser-persisted stand-in for the Phase 2 backend. Only services may import this. */
export interface MockDatabase {
  people: Person[];
  teams: TeamRef[];
  projects: Project[];
  members: Array<{ projectId: string; userId: string; role: ProjectRole; joinedAt: string }>;
  tasks: TaskRecord[];
  comments: CommentRecord[];
  attachments: AttachmentRecord[];
  activities: ActivityRecord[];
  /** Last task number issued per project, so codes are never reused after a delete. */
  sequences: Record<string, number>;
}

const DB_KEY = 'devflow_p2_db_v1';
const LATENCY_MS = 140;

let cache: MockDatabase | null = null;

export function currentUser(): User {
  const raw = localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
  if (!raw) throw new ApiClientError('Phiên đăng nhập đã hết hạn.', 401, 'UNAUTHORIZED');
  return JSON.parse(raw) as User;
}

function persist(db: MockDatabase): void {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
  } catch {
    throw new ApiClientError('Bộ nhớ trình duyệt đã đầy, không thể lưu thay đổi.', 507, 'STORAGE_FULL');
  }
}

function load(): MockDatabase {
  if (cache) return cache;
  const raw = localStorage.getItem(DB_KEY);
  if (raw) {
    try {
      cache = JSON.parse(raw) as MockDatabase;
      return cache;
    } catch {
      localStorage.removeItem(DB_KEY);
    }
  }
  const seeded = createSeed(currentUser());
  persist(seeded);
  cache = seeded;
  return seeded;
}

const delay = () => new Promise<void>((resolve) => window.setTimeout(resolve, LATENCY_MS));

export async function query<T>(read: (db: MockDatabase) => T): Promise<T> {
  await delay();
  return structuredClone(read(load()));
}

/** Runs a change against a copy so that a thrown error leaves the stored data untouched. */
export async function mutate<T>(write: (db: MockDatabase) => T): Promise<T> {
  await delay();
  const draft = structuredClone(load());
  const result = write(draft);
  persist(draft);
  cache = draft;
  changeBus.emit();
  return structuredClone(result);
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key === DB_KEY) {
      cache = null;
      changeBus.emit();
    }
  });
}

export const newId = (prefix: string) => `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

export function findPerson(db: MockDatabase, id: string | null): Person | null {
  return id ? (db.people.find((p) => p.id === id) ?? null) : null;
}

export function requireProject(db: MockDatabase, projectId: string): Project {
  const project = db.projects.find((p) => p.id === projectId);
  if (!project) throw new ApiClientError('Không tìm thấy dự án.', 404, 'PROJECT_NOT_FOUND');
  return project;
}

export function roleOf(db: MockDatabase, projectId: string, userId: string): ProjectRole | null {
  return db.members.find((m) => m.projectId === projectId && m.userId === userId)?.role ?? null;
}

export function canView(db: MockDatabase, project: Project): boolean {
  const me = currentUser();
  if (me.role === 'ADMIN' || project.visibility === 'ORGANIZATION') return true;
  if (roleOf(db, project.id, me.id)) return true;
  if (project.visibility === 'TEAM' && project.teamId) {
    const teamName = db.teams.find((t) => t.id === project.teamId)?.name;
    return Boolean(teamName) && findPerson(db, me.id)?.teamName === teamName;
  }
  return false;
}

export function requireVisibleProject(db: MockDatabase, projectId: string): Project {
  const project = requireProject(db, projectId);
  if (!canView(db, project)) throw new ApiClientError('Bạn không có quyền xem dự án này.', 403, 'FORBIDDEN');
  return project;
}

export function requireCapability(db: MockDatabase, projectId: string, capability: ProjectCapability): Project {
  const project = requireProject(db, projectId);
  const me = currentUser();
  if (me.role !== 'ADMIN' && !roleAllows(roleOf(db, projectId, me.id), capability)) {
    throw new ApiClientError('Bạn không có quyền thực hiện thao tác này trong dự án.', 403, 'FORBIDDEN');
  }
  if (project.status === 'ARCHIVED' && capability === 'contribute') {
    throw new ApiClientError('Dự án đã lưu trữ nên chỉ có thể xem.', 409, 'PROJECT_ARCHIVED');
  }
  return project;
}

export function computeStats(tasks: TaskRecord[]): TaskStats {
  const count = (status: TaskRecord['status']) => tasks.filter((t) => t.status === status).length;
  return {
    total: tasks.length,
    backlog: count('BACKLOG'),
    todo: count('TODO'),
    inProgress: count('IN_PROGRESS'),
    inReview: count('IN_REVIEW'),
    done: count('DONE'),
    cancelled: count('CANCELLED'),
    overdue: tasks.filter(isOverdue).length,
  };
}

export function logActivity(
  db: MockDatabase,
  projectId: string,
  type: ProjectActivityType,
  details: { task?: TaskRecord; subject?: string | null; from?: string | null; to?: string | null } = {},
): void {
  const createdAt = new Date().toISOString();
  db.activities.push({
    id: newId('act'),
    projectId,
    type,
    actorId: currentUser().id,
    taskId: details.task?.id ?? null,
    taskNumber: details.task?.number ?? null,
    subject: details.task?.title ?? details.subject ?? null,
    from: details.from ?? null,
    to: details.to ?? null,
    createdAt,
  });
  const project = db.projects.find((p) => p.id === projectId);
  if (project) project.updatedAt = createdAt;
}
