import type { ProjectMember, ProjectRole } from '@/types/project';
import { isClosedStatus, normalizeText } from '@/utils/task';
import { directoryService, rememberPeople } from './directoryService';
import { ApiClientError } from './httpClient';
import {
  currentUser,
  findPerson,
  logActivity,
  mutate,
  query,
  requireCapability,
  requireProject,
  requireVisibleProject,
  roleOf,
  type MockDatabase,
} from './mock/mockDb';

export interface ProjectMemberService {
  list(projectId: string, params?: { keyword?: string; role?: ProjectRole | 'ALL' }): Promise<ProjectMember[]>;
  add(projectId: string, userId: string, role: ProjectRole): Promise<void>;
  updateRole(projectId: string, userId: string, role: ProjectRole): Promise<void>;
  remove(projectId: string, userId: string): Promise<void>;
}

/** Only a Project Admin may grant, change or revoke the Project Admin role. */
function authorize(db: MockDatabase, projectId: string, ...roles: Array<ProjectRole | null>): void {
  requireCapability(db, projectId, roles.includes('PROJECT_ADMIN') ? 'administer' : 'manage');
}

function assertKeepsAdmin(db: MockDatabase, projectId: string, userId: string): void {
  const otherAdmin = db.members.some(
    (m) => m.projectId === projectId && m.userId !== userId && m.role === 'PROJECT_ADMIN',
  );
  if (roleOf(db, projectId, userId) === 'PROJECT_ADMIN' && !otherAdmin) {
    throw new ApiClientError('Dự án cần ít nhất một Project Admin.', 409, 'LAST_ADMIN');
  }
}

export const projectMemberService: ProjectMemberService = {
  list(projectId, { keyword = '', role = 'ALL' } = {}) {
    return query((db) => {
      requireVisibleProject(db, projectId);
      const needle = normalizeText(keyword);
      return db.members
        .filter((m) => m.projectId === projectId && (role === 'ALL' || m.role === role))
        .flatMap((m) => {
          const person = findPerson(db, m.userId);
          if (!person) return [];
          const openTaskCount = db.tasks.filter(
            (t) => t.projectId === projectId && t.assigneeId === m.userId && !isClosedStatus(t.status),
          ).length;
          return [{ ...m, person, openTaskCount }];
        })
        .filter((m) => !needle || normalizeText(`${m.person.fullName} ${m.person.email}`).includes(needle))
        .sort((a, b) => a.person.fullName.localeCompare(b.person.fullName, 'vi'));
    });
  },

  async add(projectId, userId, role) {
    const directory = await directoryService.getDirectory();
    await mutate((db) => {
      authorize(db, projectId, role);
      if (roleOf(db, projectId, userId)) {
        throw new ApiClientError('Người này đã là thành viên dự án.', 409, 'ALREADY_MEMBER');
      }
      rememberPeople(db, directory, [userId]);
      db.members.push({ projectId, userId, role, joinedAt: new Date().toISOString() });
      logActivity(db, projectId, 'MEMBER_ADDED', { subject: findPerson(db, userId)?.fullName, to: role });
    });
  },

  updateRole(projectId, userId, role) {
    return mutate((db) => {
      const member = db.members.find((m) => m.projectId === projectId && m.userId === userId);
      if (!member) throw new ApiClientError('Không tìm thấy thành viên.', 404, 'MEMBER_NOT_FOUND');
      const previous = member.role;
      authorize(db, projectId, previous, role);
      if (previous === role) return;
      assertKeepsAdmin(db, projectId, userId);
      member.role = role;
      logActivity(db, projectId, 'MEMBER_ROLE_CHANGED', {
        subject: findPerson(db, userId)?.fullName,
        from: previous,
        to: role,
      });
    });
  },

  remove(projectId, userId) {
    return mutate((db) => {
      // Anyone may leave a project; removing someone else needs management rights.
      if (userId !== currentUser().id) authorize(db, projectId, roleOf(db, projectId, userId));
      if (requireProject(db, projectId).managerId === userId) {
        throw new ApiClientError('Hãy chuyển vai trò quản lý dự án cho người khác trước khi gỡ.', 409, 'IS_MANAGER');
      }
      assertKeepsAdmin(db, projectId, userId);
      logActivity(db, projectId, 'MEMBER_REMOVED', { subject: findPerson(db, userId)?.fullName });
      db.members = db.members.filter((m) => !(m.projectId === projectId && m.userId === userId));
      db.tasks
        .filter((t) => t.projectId === projectId && t.assigneeId === userId && !isClosedStatus(t.status))
        .forEach((t) => {
          t.assigneeId = null;
          t.updatedAt = new Date().toISOString();
        });
    });
  },
};
