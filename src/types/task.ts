import type { Person } from './project';

export type TaskStatus = 'BACKLOG' | 'TODO' | 'IN_PROGRESS' | 'IN_REVIEW' | 'DONE' | 'CANCELLED';

export type TaskPriority = 'URGENT' | 'HIGH' | 'MEDIUM' | 'LOW';

export interface TaskRecord {
  id: string;
  projectId: string;
  /** Sequence inside the project; the visible code is `${project.code}-${number}`. */
  number: number;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  assigneeId: string | null;
  creatorId: string;
  startDate: string | null;
  dueDate: string | null;
  labels: string[];
  /** Position inside a board column, ascending. */
  rank: number;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
}

export interface Task extends TaskRecord {
  code: string;
  projectName: string;
  assignee: Person | null;
  creator: Person | null;
  commentCount: number;
  attachmentCount: number;
}

export interface TaskInput {
  projectId: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  assigneeId: string | null;
  startDate: string | null;
  dueDate: string | null;
  labels: string[];
}

export type TaskPatch = Partial<Omit<TaskInput, 'projectId'>>;

export type TaskSortField = 'number' | 'title' | 'status' | 'priority' | 'startDate' | 'dueDate' | 'updatedAt';

export interface CommentRecord {
  id: string;
  taskId: string;
  authorId: string;
  body: string;
  mentionIds: string[];
  createdAt: string;
}

export interface TaskComment extends CommentRecord {
  author: Person | null;
}

export interface AttachmentRecord {
  id: string;
  taskId: string;
  name: string;
  size: number;
  mimeType: string;
  uploadedById: string;
  createdAt: string;
}

export interface TaskAttachment extends AttachmentRecord {
  uploadedBy: Person | null;
}
