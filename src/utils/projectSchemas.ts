import { z } from 'zod';

export const PROJECT_CODE_REGEX = /^[A-Z][A-Z0-9]{1,9}$/;

export const projectSchema = z
  .object({
    name: z.string().trim().min(1, 'Vui lòng nhập tên dự án').max(120, 'Tên dự án tối đa 120 ký tự'),
    code: z
      .string()
      .trim()
      .min(1, 'Vui lòng nhập mã dự án')
      .regex(PROJECT_CODE_REGEX, 'Mã gồm 2-10 chữ in hoa hoặc số, bắt đầu bằng chữ'),
    description: z.string().trim().max(2000, 'Mô tả tối đa 2000 ký tự'),
    managerId: z.string().min(1, 'Vui lòng chọn người quản lý'),
    teamId: z.string(),
    startDate: z.string(),
    endDate: z.string(),
    status: z.enum(['PLANNING', 'ACTIVE', 'ON_HOLD', 'COMPLETED', 'ARCHIVED']),
    visibility: z.enum(['PRIVATE', 'TEAM', 'ORGANIZATION']),
  })
  .refine((v) => !v.startDate || !v.endDate || v.endDate >= v.startDate, {
    message: 'Ngày kết thúc không được trước ngày bắt đầu',
    path: ['endDate'],
  });

export type ProjectFormValues = z.infer<typeof projectSchema>;

export const taskSchema = z
  .object({
    projectId: z.string().min(1, 'Vui lòng chọn dự án'),
    title: z.string().trim().min(1, 'Vui lòng nhập tên công việc').max(200, 'Tên công việc tối đa 200 ký tự'),
    description: z.string().trim().max(5000, 'Mô tả tối đa 5000 ký tự'),
    assigneeId: z.string(),
    priority: z.enum(['URGENT', 'HIGH', 'MEDIUM', 'LOW']),
    status: z.enum(['BACKLOG', 'TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE', 'CANCELLED']),
    startDate: z.string(),
    dueDate: z.string(),
    labels: z.array(z.string()),
  })
  .refine((v) => !v.startDate || !v.dueDate || v.dueDate >= v.startDate, {
    message: 'Hạn hoàn thành không được trước ngày bắt đầu',
    path: ['dueDate'],
  });

export type TaskFormValues = z.infer<typeof taskSchema>;
