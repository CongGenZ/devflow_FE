import { PROJECT_ROLE_META, TASK_STATUS_META } from '@/constants/project';
import type { ProjectActivity } from '@/types/activity';
import type { ProjectRole } from '@/types/project';
import type { TaskStatus } from '@/types/task';

export interface ActivitySentence {
  /** Text before the linked task or named subject. */
  before: string;
  /** Text after it. */
  after: string;
}

const status = (code: string | null) => (code ? (TASK_STATUS_META[code as TaskStatus]?.label ?? code) : '—');
const role = (code: string | null) => (code ? (PROJECT_ROLE_META[code as ProjectRole]?.label ?? code) : '—');

export function describeActivity(a: ProjectActivity): ActivitySentence {
  switch (a.type) {
    case 'PROJECT_CREATED':
      return { before: 'đã tạo dự án', after: '' };
    case 'PROJECT_UPDATED':
      return { before: `đã ${a.to ?? 'cập nhật'} dự án`, after: '' };
    case 'TASK_CREATED':
      return { before: 'đã tạo công việc', after: '' };
    case 'TASK_UPDATED':
      return { before: `đã sửa ${a.to ?? 'thông tin'} của`, after: '' };
    case 'TASK_DELETED':
      return { before: 'đã xóa công việc', after: '' };
    case 'STATUS_CHANGED':
      return { before: 'đã chuyển', after: `từ ${status(a.from)} sang ${status(a.to)}` };
    case 'ASSIGNEE_CHANGED':
      return a.to
        ? { before: 'đã giao', after: `cho ${a.to}` }
        : { before: 'đã bỏ giao', after: a.from ? `khỏi ${a.from}` : '' };
    case 'COMMENT_ADDED':
      return { before: 'đã bình luận về', after: '' };
    case 'ATTACHMENT_ADDED':
      return { before: `đã tải “${a.to}” lên`, after: '' };
    case 'ATTACHMENT_REMOVED':
      return { before: `đã gỡ tệp “${a.from}” khỏi`, after: '' };
    case 'MEMBER_ADDED':
      return { before: 'đã thêm', after: `làm ${role(a.to)}` };
    case 'MEMBER_REMOVED':
      return { before: 'đã gỡ', after: 'khỏi dự án' };
    case 'MEMBER_ROLE_CHANGED':
      return { before: 'đã đổi vai trò của', after: `từ ${role(a.from)} sang ${role(a.to)}` };
  }
}
