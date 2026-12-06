import type { BadgeTone } from '@/components/common/StatusBadge';
import type { ActivityCategory, ProjectActivityType } from '@/types/activity';
import type { ProjectRole, ProjectStatus, ProjectVisibility } from '@/types/project';
import type { TaskPriority, TaskStatus } from '@/types/task';

export const PROJECT_STATUS_META: Record<ProjectStatus, { label: string; tone: BadgeTone }> = {
  PLANNING: { label: 'Lập kế hoạch', tone: 'info' },
  ACTIVE: { label: 'Đang triển khai', tone: 'brand' },
  ON_HOLD: { label: 'Tạm hoãn', tone: 'warning' },
  COMPLETED: { label: 'Hoàn thành', tone: 'success' },
  ARCHIVED: { label: 'Đã lưu trữ', tone: 'neutral' },
};

export const PROJECT_STATUSES = Object.keys(PROJECT_STATUS_META) as ProjectStatus[];

export const VISIBILITY_META: Record<ProjectVisibility, { label: string; hint: string }> = {
  PRIVATE: { label: 'Riêng tư', hint: 'chỉ thành viên dự án được xem' },
  TEAM: { label: 'Trong nhóm', hint: 'thành viên dự án và nhóm thực hiện được xem' },
  ORGANIZATION: { label: 'Toàn tổ chức', hint: 'mọi người trong tổ chức được xem' },
};

export const VISIBILITIES = Object.keys(VISIBILITY_META) as ProjectVisibility[];

export const PROJECT_ROLE_META: Record<ProjectRole, { label: string; summary: string }> = {
  PROJECT_ADMIN: { label: 'Project Admin', summary: 'Toàn quyền, gồm xóa dự án và quản lý mọi thành viên' },
  PROJECT_MANAGER: { label: 'Project Manager', summary: 'Sửa dự án, quản lý công việc và thành viên' },
  DEVELOPER: { label: 'Developer', summary: 'Tạo, cập nhật và trao đổi công việc' },
  TESTER: { label: 'Tester', summary: 'Tạo, cập nhật và trao đổi công việc' },
  VIEWER: { label: 'Viewer', summary: 'Chỉ xem' },
};

export const PROJECT_ROLES = Object.keys(PROJECT_ROLE_META) as ProjectRole[];

/** Order matters: it drives board columns, sorting and selects. */
export const TASK_STATUSES: TaskStatus[] = ['BACKLOG', 'TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE', 'CANCELLED'];

export const BOARD_STATUSES: TaskStatus[] = ['BACKLOG', 'TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE'];

export const TASK_STATUS_META: Record<TaskStatus, { label: string; text: string; bar: string }> = {
  BACKLOG: { label: 'Chưa phân loại', text: 'text-[#98A2B3]', bar: 'bg-[#D0D5DD]' },
  TODO: { label: 'Cần thực hiện', text: 'text-[#667085]', bar: 'bg-[#98A2B3]' },
  IN_PROGRESS: { label: 'Đang thực hiện', text: 'text-[#4F46E5]', bar: 'bg-[#4F46E5]' },
  IN_REVIEW: { label: 'Đang kiểm tra', text: 'text-[#D97706]', bar: 'bg-[#D97706]' },
  DONE: { label: 'Hoàn thành', text: 'text-[#16A34A]', bar: 'bg-[#16A34A]' },
  CANCELLED: { label: 'Đã hủy', text: 'text-[#98A2B3]', bar: 'bg-[#E6E9F0]' },
};

export const TASK_PRIORITIES: TaskPriority[] = ['URGENT', 'HIGH', 'MEDIUM', 'LOW'];

export const TASK_PRIORITY_META: Record<TaskPriority, { label: string; text: string; weight: number }> = {
  URGENT: { label: 'Khẩn cấp', text: 'text-[#DC2626]', weight: 4 },
  HIGH: { label: 'Cao', text: 'text-[#D97706]', weight: 3 },
  MEDIUM: { label: 'Trung bình', text: 'text-[#667085]', weight: 2 },
  LOW: { label: 'Thấp', text: 'text-[#98A2B3]', weight: 1 },
};

export const TASK_LABELS: Array<{ id: string; name: string; dot: string }> = [
  { id: 'feature', name: 'Tính năng', dot: 'bg-indigo-500' },
  { id: 'bug', name: 'Lỗi', dot: 'bg-rose-500' },
  { id: 'ui', name: 'Giao diện', dot: 'bg-sky-500' },
  { id: 'api', name: 'API', dot: 'bg-violet-500' },
  { id: 'security', name: 'Bảo mật', dot: 'bg-amber-500' },
  { id: 'performance', name: 'Hiệu năng', dot: 'bg-emerald-500' },
  { id: 'tech-debt', name: 'Nợ kỹ thuật', dot: 'bg-slate-500' },
  { id: 'docs', name: 'Tài liệu', dot: 'bg-slate-400' },
];

export const ACTIVITY_CATEGORY_LABELS: Record<ActivityCategory, string> = {
  PROJECT: 'Dự án',
  TASK: 'Tạo, sửa, xóa công việc',
  STATUS: 'Đổi trạng thái',
  ASSIGNEE: 'Đổi người thực hiện',
  COMMENT: 'Bình luận',
  ATTACHMENT: 'Tệp đính kèm',
  MEMBER: 'Thành viên',
};

export const ACTIVITY_TYPE_CATEGORY: Record<ProjectActivityType, ActivityCategory> = {
  PROJECT_CREATED: 'PROJECT',
  PROJECT_UPDATED: 'PROJECT',
  TASK_CREATED: 'TASK',
  TASK_UPDATED: 'TASK',
  TASK_DELETED: 'TASK',
  STATUS_CHANGED: 'STATUS',
  ASSIGNEE_CHANGED: 'ASSIGNEE',
  COMMENT_ADDED: 'COMMENT',
  ATTACHMENT_ADDED: 'ATTACHMENT',
  ATTACHMENT_REMOVED: 'ATTACHMENT',
  MEMBER_ADDED: 'MEMBER',
  MEMBER_REMOVED: 'MEMBER',
  MEMBER_ROLE_CHANGED: 'MEMBER',
};

export const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;
