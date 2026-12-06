import type { TaskStatus } from '@/types/task';
import { todayKey } from './date';

export function isClosedStatus(status: TaskStatus): boolean {
  return status === 'DONE' || status === 'CANCELLED';
}

export function isOverdue(task: { dueDate: string | null; status: TaskStatus }): boolean {
  return task.dueDate !== null && !isClosedStatus(task.status) && task.dueDate < todayKey();
}

/** Lower-case and strip Vietnamese diacritics so "thanh toan" matches "Thanh toán". */
export function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .trim();
}
