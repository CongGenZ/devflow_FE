import { z } from 'zod';

export const USERNAME_REGEX = /^[a-zA-Z0-9._-]{3,50}$/;
export const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const PHONE_REGEX = /^[+]?[0-9\s()-]{7,20}$/;
export const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,72}$/;
export const URL_REGEX = /^https?:\/\/.+/i;

const optionalPhone = z
  .string()
  .trim()
  .optional()
  .refine((val) => !val || PHONE_REGEX.test(val), {
    message: 'Vui lòng nhập số điện thoại hợp lệ (7-20 chữ số hoặc +, -, khoảng trắng)',
  });

const optionalUrl = z
  .string()
  .trim()
  .max(500, 'URL phải dưới 500 ký tự')
  .optional()
  .refine((val) => !val || URL_REGEX.test(val), {
    message: 'URL phải bắt đầu bằng http:// hoặc https://',
  });

export const createUserSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, 'Tên đăng nhập phải có ít nhất 3 ký tự')
    .max(50, 'Tên đăng nhập không được vượt quá 50 ký tự')
    .regex(USERNAME_REGEX, 'Chỉ sử dụng chữ cái, số, dấu chấm, gạch dưới hoặc gạch nối'),
  email: z
    .string()
    .trim()
    .min(1, 'Vui lòng nhập địa chỉ email')
    .email('Vui lòng nhập email công việc hợp lệ')
    .max(255),
  fullName: z
    .string()
    .trim()
    .min(2, 'Họ và tên phải có ít nhất 2 ký tự')
    .max(100, 'Họ và tên không được vượt quá 100 ký tự'),
  password: z
    .string()
    .min(8, 'Mật khẩu phải có ít nhất 8 ký tự')
    .max(72, 'Mật khẩu không được vượt quá 72 ký tự')
    .regex(
      PASSWORD_REGEX,
      'Phải bao gồm chữ hoa, chữ thường, chữ số và ký tự đặc biệt',
    ),
  phoneNumber: optionalPhone,
  avatarUrl: optionalUrl,
  role: z.enum(['ADMIN', 'PM', 'PO', 'BA', 'LEADER', 'DEVELOPER', 'QA', 'UAT']),
  status: z.enum(['ACTIVE', 'INACTIVE', 'SUSPENDED', 'PENDING_VERIFICATION']),
});

export const updateUserProfileSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, 'Họ và tên phải có ít nhất 2 ký tự')
    .max(100, 'Họ và tên không được vượt quá 100 ký tự'),
  phoneNumber: optionalPhone,
  avatarUrl: optionalUrl,
  role: z.enum(['ADMIN', 'PM', 'PO', 'BA', 'LEADER', 'DEVELOPER', 'QA', 'UAT']),
});

export const createOrganizationSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Tên tổ chức phải có ít nhất 2 ký tự')
    .max(100, 'Tên tổ chức không được vượt quá 100 ký tự'),
  slug: z
    .string()
    .trim()
    .optional()
    .refine((val) => !val || (val.length >= 2 && val.length <= 80 && SLUG_REGEX.test(val)), {
      message: 'Slug phải dài 2-80 ký tự gồm chữ thường, số và dấu gạch nối',
    }),
  description: z
    .string()
    .trim()
    .max(2000, 'Mô tả không được vượt quá 2000 ký tự')
    .optional(),
  logoUrl: optionalUrl,
});

export const updateOrganizationSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Tên tổ chức phải có ít nhất 2 ký tự')
    .max(100, 'Tên tổ chức không được vượt quá 100 ký tự'),
  description: z
    .string()
    .trim()
    .max(2000, 'Mô tả không được vượt quá 2000 ký tự')
    .optional(),
  logoUrl: optionalUrl,
  status: z.enum(['ACTIVE', 'SUSPENDED']),
});

export const addOrganizationMemberSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Vui lòng nhập email')
    .email('Vui lòng nhập địa chỉ email người dùng hợp lệ'),
  role: z.enum(['OWNER', 'ADMIN', 'MEMBER']),
});

export const createTeamSchema = z.object({
  organizationId: z.string().min(1, 'Vui lòng chọn tổ chức'),
  name: z
    .string()
    .trim()
    .min(2, 'Tên nhóm phải có ít nhất 2 ký tự')
    .max(80, 'Tên nhóm không được vượt quá 80 ký tự'),
  description: z
    .string()
    .trim()
    .max(500, 'Mô tả không được vượt quá 500 ký tự')
    .optional(),
  leaderId: z.string().optional(),
});

export const updateTeamSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Tên nhóm phải có ít nhất 2 ký tự')
    .max(80, 'Tên nhóm không được vượt quá 80 ký tự'),
  description: z
    .string()
    .trim()
    .max(500, 'Mô tả không được vượt quá 500 ký tự')
    .optional(),
  status: z.enum(['ACTIVE', 'ON_HOLD', 'ARCHIVED']),
  leaderId: z.string().nullable().optional(),
});

export const addTeamMemberSchema = z.object({
  userId: z.string().min(1, 'Vui lòng chọn thành viên tổ chức'),
  role: z.enum(['TEAM_LEAD', 'MEMBER']),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Vui lòng nhập mật khẩu hiện tại'),
    newPassword: z
      .string()
      .min(8, 'Mật khẩu mới phải có ít nhất 8 ký tự')
      .max(72, 'Mật khẩu mới không được vượt quá 72 ký tự')
      .regex(
        PASSWORD_REGEX,
        'Phải bao gồm chữ hoa, chữ thường, chữ số và ký tự đặc biệt',
      ),
    confirmPassword: z.string().min(1, 'Vui lòng xác nhận mật khẩu mới'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Mật khẩu xác nhận không khớp',
    path: ['confirmPassword'],
  });

export const resetPasswordSchema = z
  .object({
    newPassword: z
      .string()
      .min(8, 'Mật khẩu mới phải có ít nhất 8 ký tự')
      .max(72, 'Mật khẩu mới không được vượt quá 72 ký tự')
      .regex(
        PASSWORD_REGEX,
        'Phải bao gồm chữ hoa, chữ thường, chữ số và ký tự đặc biệt',
      ),
    confirmPassword: z.string().min(1, 'Vui lòng xác nhận mật khẩu mới'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Mật khẩu xác nhận không khớp',
    path: ['confirmPassword'],
  });

export const loginSchema = z.object({
  email: z.string().trim().email('Vui lòng nhập địa chỉ email hợp lệ'),
  password: z.string().min(1, 'Vui lòng nhập mật khẩu'),
});

