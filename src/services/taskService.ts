import { MAX_ATTACHMENT_BYTES, TASK_PRIORITY_META, TASK_STATUSES } from '@/constants/project';
import type { PageResponse, SortDirection } from '@/types/common';
import type {
  Task,
  TaskAttachment,
  TaskComment,
  TaskInput,
  TaskPatch,
  TaskPriority,
  TaskRecord,
  TaskSortField,
  TaskStatus,
} from '@/types/task';
import { paginate } from '@/utils/paginate';
import { isClosedStatus, isOverdue, normalizeText } from '@/utils/task';
import { ApiClientError } from './httpClient';
import { blobStore } from './mock/blobStore';
import {
  canView,
  currentUser,
  findPerson,
  logActivity,
  mutate,
  newId,
  query,
  requireCapability,
  requireProject,
  requireVisibleProject,
  roleOf,
  type MockDatabase,
} from './mock/mockDb';

export interface TaskFilters {
  keyword?: string;
  status?: TaskStatus | 'ALL' | 'OPEN' | 'OVERDUE';
  priority?: TaskPriority | 'ALL';
  /** A user id, 'UNASSIGNED' or 'ALL'. */
  assigneeId?: string;
}

export interface ListTasksParams extends TaskFilters {
  /** Omit to search across every project the user can see. */
  projectId?: string;
  sortField?: TaskSortField;
  sortDirection?: SortDirection;
  page?: number;
  size?: number;
}

export interface TaskService {
  list(params: ListTasksParams): Promise<PageResponse<Task>>;
  /** Every matching task of a project in board order, without pagination. */
  listBoard(projectId: string, filters?: TaskFilters): Promise<Task[]>;
  getById(id: string): Promise<Task>;
  create(input: TaskInput): Promise<Task>;
  update(id: string, patch: TaskPatch): Promise<Task>;
  /** Move on the board: into `status`, before `beforeTaskId` or at the end of the column. */
  move(id: string, status: TaskStatus, beforeTaskId: string | null): Promise<void>;
  remove(id: string): Promise<void>;
  listComments(taskId: string): Promise<TaskComment[]>;
  addComment(taskId: string, body: string, mentionIds: string[]): Promise<void>;
  listAttachments(taskId: string): Promise<TaskAttachment[]>;
  addAttachment(taskId: string, file: File): Promise<void>;
  getAttachmentContent(attachmentId: string): Promise<Blob>;
  removeAttachment(attachmentId: string): Promise<void>;
}

function toTask(db: MockDatabase, record: TaskRecord): Task {
  const project = requireProject(db, record.projectId);
  return {
    ...record,
    code: `${project.code}-${record.number}`,
    projectName: project.name,
    assignee: findPerson(db, record.assigneeId),
    creator: findPerson(db, record.creatorId),
    commentCount: db.comments.filter((c) => c.taskId === record.id).length,
    attachmentCount: db.attachments.filter((a) => a.taskId === record.id).length,
  };
}

function requireTask(db: MockDatabase, id: string): TaskRecord {
  const task = db.tasks.find((t) => t.id === id);
  if (!task) throw new ApiClientError('Công việc không tồn tại hoặc đã bị xóa.', 404, 'TASK_NOT_FOUND');
  return task;
}

function requireVisibleTask(db: MockDatabase, id: string): TaskRecord {
  const task = requireTask(db, id);
  requireVisibleProject(db, task.projectId);
  return task;
}

function requireEditableTask(db: MockDatabase, id: string): TaskRecord {
  const task = requireTask(db, id);
  requireCapability(db, task.projectId, 'contribute');
  return task;
}

function matches(task: Task, filters: TaskFilters): boolean {
  const { keyword = '', status = 'ALL', priority = 'ALL', assigneeId = 'ALL' } = filters;
  const needle = normalizeText(keyword);
  if (needle && !normalizeText(`${task.code} ${task.title}`).includes(needle)) return false;
  if (status === 'OPEN' && isClosedStatus(task.status)) return false;
  if (status === 'OVERDUE' && !isOverdue(task)) return false;
  if (status !== 'ALL' && status !== 'OPEN' && status !== 'OVERDUE' && task.status !== status) return false;
  if (priority !== 'ALL' && task.priority !== priority) return false;
  if (assigneeId === 'UNASSIGNED') return task.assigneeId === null;
  return assigneeId === 'ALL' || task.assigneeId === assigneeId;
}

function compare(a: Task, b: Task, field: TaskSortField): number {
  switch (field) {
    case 'number':
      return a.projectName.localeCompare(b.projectName, 'vi') || a.number - b.number;
    case 'status':
      return TASK_STATUSES.indexOf(a.status) - TASK_STATUSES.indexOf(b.status);
    case 'priority':
      return TASK_PRIORITY_META[a.priority].weight - TASK_PRIORITY_META[b.priority].weight;
    default:
      return String(a[field] ?? '').localeCompare(String(b[field] ?? ''), 'vi');
  }
}

function assertDates(startDate: string | null, dueDate: string | null): void {
  if (startDate && dueDate && dueDate < startDate) {
    throw new ApiClientError('Hạn hoàn thành không được trước ngày bắt đầu.', 400, 'VALIDATION');
  }
}

function assertAssignee(db: MockDatabase, projectId: string, assigneeId: string | null): void {
  if (assigneeId && !roleOf(db, projectId, assigneeId)) {
    throw new ApiClientError('Người thực hiện phải là thành viên của dự án.', 400, 'ASSIGNEE_NOT_MEMBER');
  }
}

const columnOf = (db: MockDatabase, projectId: string, status: TaskStatus) =>
  db.tasks.filter((t) => t.projectId === projectId && t.status === status).sort((a, b) => a.rank - b.rank);

function nextRank(db: MockDatabase, projectId: string, status: TaskStatus): number {
  const column = columnOf(db, projectId, status);
  return (column[column.length - 1]?.rank ?? 0) + 1000;
}

function changeStatus(db: MockDatabase, task: TaskRecord, status: TaskStatus): void {
  if (task.status === status) return;
  logActivity(db, task.projectId, 'STATUS_CHANGED', { task, from: task.status, to: status });
  task.status = status;
  task.completedAt = status === 'DONE' ? new Date().toISOString() : null;
}

export const taskService: TaskService = {
  list(params) {
    const { projectId, sortField = 'updatedAt', sortDirection = 'desc', page = 0, size = 12 } = params;
    return query((db) => {
      if (projectId) requireVisibleProject(db, projectId);
      const visibleIds = new Set(
        db.projects
          .filter((p) => (projectId ? p.id === projectId : p.status !== 'ARCHIVED' && canView(db, p)))
          .map((p) => p.id),
      );
      const found = db.tasks
        .filter((t) => visibleIds.has(t.projectId))
        .map((t) => toTask(db, t))
        .filter((t) => matches(t, params))
        .sort((a, b) => {
          // Tasks without a date always go last, whichever direction is chosen.
          if ((sortField === 'dueDate' || sortField === 'startDate') && !a[sortField] !== !b[sortField]) {
            return a[sortField] ? -1 : 1;
          }
          const result = compare(a, b, sortField);
          return sortDirection === 'asc' ? result : -result;
        });
      return paginate(found, page, size);
    });
  },

  listBoard(projectId, filters = {}) {
    return query((db) => {
      requireVisibleProject(db, projectId);
      return db.tasks
        .filter((t) => t.projectId === projectId)
        .sort((a, b) => a.rank - b.rank)
        .map((t) => toTask(db, t))
        .filter((t) => matches(t, filters));
    });
  },

  getById(id) {
    return query((db) => toTask(db, requireVisibleTask(db, id)));
  },

  create(input) {
    return mutate((db) => {
      requireCapability(db, input.projectId, 'contribute');
      if (!input.title.trim()) throw new ApiClientError('Tên công việc là bắt buộc.', 400, 'VALIDATION');
      assertDates(input.startDate, input.dueDate);
      assertAssignee(db, input.projectId, input.assigneeId);
      const now = new Date().toISOString();
      const number = (db.sequences[input.projectId] ?? 0) + 1;
      db.sequences[input.projectId] = number;
      const task: TaskRecord = {
        ...input,
        title: input.title.trim(),
        id: newId('tsk'),
        number,
        creatorId: currentUser().id,
        rank: nextRank(db, input.projectId, input.status),
        createdAt: now,
        updatedAt: now,
        completedAt: input.status === 'DONE' ? now : null,
      };
      db.tasks.push(task);
      logActivity(db, task.projectId, 'TASK_CREATED', { task });
      return toTask(db, task);
    });
  },

  update(id, patch) {
    return mutate((db) => {
      const task = requireEditableTask(db, id);
      if (patch.title !== undefined && !patch.title.trim()) {
        throw new ApiClientError('Tên công việc là bắt buộc.', 400, 'VALIDATION');
      }
      assertDates(
        patch.startDate !== undefined ? patch.startDate : task.startDate,
        patch.dueDate !== undefined ? patch.dueDate : task.dueDate,
      );

      const edited: string[] = [];
      const note = (changed: boolean, label: string) => {
        if (changed) edited.push(label);
      };
      note(patch.title !== undefined && patch.title.trim() !== task.title, 'tên');
      note(patch.description !== undefined && patch.description !== task.description, 'mô tả');
      note(patch.priority !== undefined && patch.priority !== task.priority, 'độ ưu tiên');
      note(patch.startDate !== undefined && patch.startDate !== task.startDate, 'ngày bắt đầu');
      note(patch.dueDate !== undefined && patch.dueDate !== task.dueDate, 'hạn hoàn thành');
      note(patch.labels !== undefined && patch.labels.join() !== task.labels.join(), 'nhãn');

      const { status, ...fields } = patch;
      const reassigned = fields.assigneeId !== undefined && fields.assigneeId !== task.assigneeId;
      const moved = status !== undefined && status !== task.status;
      if (!reassigned && !moved && edited.length === 0) return toTask(db, task);

      if (reassigned) {
        const next = fields.assigneeId ?? null;
        assertAssignee(db, task.projectId, next);
        logActivity(db, task.projectId, 'ASSIGNEE_CHANGED', {
          task,
          from: findPerson(db, task.assigneeId)?.fullName ?? null,
          to: findPerson(db, next)?.fullName ?? null,
        });
      }
      if (status !== undefined && moved) {
        task.rank = nextRank(db, task.projectId, status);
        changeStatus(db, task, status);
      }
      Object.assign(task, fields);
      task.title = task.title.trim();
      task.updatedAt = new Date().toISOString();
      if (edited.length > 0) logActivity(db, task.projectId, 'TASK_UPDATED', { task, to: edited.join(', ') });
      return toTask(db, task);
    });
  },

  move(id, status, beforeTaskId) {
    return mutate((db) => {
      const task = requireEditableTask(db, id);
      const column = columnOf(db, task.projectId, status).filter((t) => t.id !== id);
      const index = beforeTaskId ? column.findIndex((t) => t.id === beforeTaskId) : -1;
      column.splice(index === -1 ? column.length : index, 0, task);
      column.forEach((item, position) => {
        item.rank = (position + 1) * 1000;
      });
      if (task.status !== status) task.updatedAt = new Date().toISOString();
      changeStatus(db, task, status);
    });
  },

  async remove(id) {
    const fileIds = await mutate((db) => {
      const task = requireEditableTask(db, id);
      const files = db.attachments.filter((a) => a.taskId === id).map((a) => a.id);
      logActivity(db, task.projectId, 'TASK_DELETED', { task });
      db.tasks = db.tasks.filter((t) => t.id !== id);
      db.comments = db.comments.filter((c) => c.taskId !== id);
      db.attachments = db.attachments.filter((a) => a.taskId !== id);
      return files;
    });
    await Promise.allSettled(fileIds.map((fileId) => blobStore.remove(fileId)));
  },

  listComments(taskId) {
    return query((db) => {
      requireVisibleTask(db, taskId);
      return db.comments
        .filter((c) => c.taskId === taskId)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
        .map((c) => ({ ...c, author: findPerson(db, c.authorId) }));
    });
  },

  addComment(taskId, body, mentionIds) {
    return mutate((db) => {
      const task = requireEditableTask(db, taskId);
      if (!body.trim()) throw new ApiClientError('Nội dung bình luận trống.', 400, 'VALIDATION');
      db.comments.push({
        id: newId('cmt'),
        taskId,
        authorId: currentUser().id,
        body: body.trim(),
        mentionIds,
        createdAt: new Date().toISOString(),
      });
      logActivity(db, task.projectId, 'COMMENT_ADDED', { task });
    });
  },

  listAttachments(taskId) {
    return query((db) => {
      requireVisibleTask(db, taskId);
      return db.attachments
        .filter((a) => a.taskId === taskId)
        .map((a) => ({ ...a, uploadedBy: findPerson(db, a.uploadedById) }));
    });
  },

  async addAttachment(taskId, file) {
    if (file.size > MAX_ATTACHMENT_BYTES) {
      throw new ApiClientError(`Tệp ${file.name} vượt quá 10 MB.`, 413, 'FILE_TOO_LARGE');
    }
    const id = newId('att');
    await blobStore.put(id, file);
    try {
      await mutate((db) => {
        const task = requireEditableTask(db, taskId);
        db.attachments.push({
          id,
          taskId,
          name: file.name,
          size: file.size,
          mimeType: file.type,
          uploadedById: currentUser().id,
          createdAt: new Date().toISOString(),
        });
        logActivity(db, task.projectId, 'ATTACHMENT_ADDED', { task, to: file.name });
      });
    } catch (error) {
      await blobStore.remove(id);
      throw error;
    }
  },

  async getAttachmentContent(attachmentId) {
    const blob = await blobStore.get(attachmentId);
    if (!blob) throw new ApiClientError('Nội dung tệp không còn trên trình duyệt này.', 404, 'FILE_MISSING');
    return blob;
  },

  async removeAttachment(attachmentId) {
    await mutate((db) => {
      const attachment = db.attachments.find((a) => a.id === attachmentId);
      if (!attachment) throw new ApiClientError('Không tìm thấy tệp.', 404, 'FILE_MISSING');
      const task = requireEditableTask(db, attachment.taskId);
      db.attachments = db.attachments.filter((a) => a.id !== attachmentId);
      logActivity(db, task.projectId, 'ATTACHMENT_REMOVED', { task, from: attachment.name });
    });
    await blobStore.remove(attachmentId);
  },
};
