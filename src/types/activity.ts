import type { Person } from './project';

export type ProjectActivityType =
  | 'PROJECT_CREATED'
  | 'PROJECT_UPDATED'
  | 'TASK_CREATED'
  | 'TASK_UPDATED'
  | 'TASK_DELETED'
  | 'STATUS_CHANGED'
  | 'ASSIGNEE_CHANGED'
  | 'COMMENT_ADDED'
  | 'ATTACHMENT_ADDED'
  | 'ATTACHMENT_REMOVED'
  | 'MEMBER_ADDED'
  | 'MEMBER_REMOVED'
  | 'MEMBER_ROLE_CHANGED';

export type ActivityCategory = 'PROJECT' | 'TASK' | 'STATUS' | 'ASSIGNEE' | 'COMMENT' | 'ATTACHMENT' | 'MEMBER';

export interface ActivityRecord {
  id: string;
  projectId: string;
  type: ProjectActivityType;
  actorId: string;
  taskId: string | null;
  taskNumber: number | null;
  /** Task title, project name or member name, captured when the event happened. */
  subject: string | null;
  /** Previous and new value: status code, person name, role code, field list or file name. */
  from: string | null;
  to: string | null;
  createdAt: string;
}

export interface ProjectActivity extends ActivityRecord {
  actor: Person | null;
  taskCode: string | null;
  projectName: string;
}
