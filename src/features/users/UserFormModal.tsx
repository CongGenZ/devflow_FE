import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { ModalDialog } from '@/components/common/ModalDialog';
import { getStatusLabel } from '@/components/common/StatusBadge';
import { useToast } from '@/hooks/useToast';
import { ApiClientError } from '@/services/httpClient';
import { userService } from '@/services/userService';
import type { User, UserRole, UserStatus } from '@/types/user';
import { createUserSchema, updateUserProfileSchema } from '@/utils/validation';

interface UserFormModalProps {
  open: boolean;
  onClose: () => void;
  user?: User | null;
  onSuccess: (user: User) => void;
}

interface UserFormValues {
  username: string;
  email: string;
  password: string;
  fullName: string;
  phoneNumber?: string;
  avatarUrl?: string;
  role: UserRole;
  status: UserStatus;
}

const USER_ROLES: UserRole[] = [
  'ADMIN',
  'PM',
  'PO',
  'BA',
  'LEADER',
  'DEVELOPER',
  'QA',
  'UAT',
];

const USER_STATUSES: UserStatus[] = [
  'ACTIVE',
  'PENDING_VERIFICATION',
  'INACTIVE',
  'SUSPENDED',
];

export function UserFormModal({ open, onClose, user, onSuccess }: UserFormModalProps) {
  const isEditing = Boolean(user);
  const toast = useToast();

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<UserFormValues>({
    resolver: zodResolver(isEditing ? updateUserProfileSchema : createUserSchema) as never,
    defaultValues: {
      username: '',
      email: '',
      password: '',
      fullName: '',
      phoneNumber: '',
      avatarUrl: '',
      role: 'DEVELOPER',
      status: 'ACTIVE',
    },
  });

  useEffect(() => {
    if (!open) return;
    if (user) {
      reset({
        username: user.username,
        email: user.email,
        password: '',
        fullName: user.fullName,
        phoneNumber: user.phoneNumber ?? '',
        avatarUrl: user.avatarUrl ?? '',
        role: user.role,
        status: user.status,
      });
    } else {
      reset({
        username: '',
        email: '',
        password: '',
        fullName: '',
        phoneNumber: '',
        avatarUrl: '',
        role: 'DEVELOPER',
        status: 'ACTIVE',
      });
    }
  }, [open, user, reset]);

  const onSubmit = async (values: UserFormValues) => {
    try {
      let saved: User;
      if (isEditing && user) {
        saved = await userService.updateUserProfile(user.id, {
          fullName: values.fullName,
          phoneNumber: values.phoneNumber,
          avatarUrl: values.avatarUrl,
        });
        // Platform role is changed through its own ADMIN-only endpoint.
        if (values.role !== user.role) {
          saved = await userService.updateUserRole(user.id, values.role);
        }
      } else {
        saved = await userService.createUser({
          username: values.username,
          email: values.email,
          password: values.password,
          fullName: values.fullName,
          phoneNumber: values.phoneNumber,
          avatarUrl: values.avatarUrl,
          role: values.role,
          status: values.status,
        });
      }

      toast.success(
        isEditing ? 'Đã cập nhật hồ sơ người dùng' : 'Đã tạo người dùng',
        `${saved.fullName} (@${saved.username}) đã được lưu thành công.`,
      );
      onSuccess(saved);
      onClose();
    } catch (err) {
      if (err instanceof ApiClientError && err.fieldErrors?.length) {
        // Show backend validation errors next to the matching inputs.
        err.fieldErrors.forEach(({ field, message }) => {
          setError(field as keyof UserFormValues, { type: 'server', message });
        });
        toast.error(
          'Dữ liệu không hợp lệ',
          err.fieldErrors.map((f) => `${f.field}: ${f.message}`).join('; '),
        );
        return;
      }
      const message = err instanceof ApiClientError ? err.message : 'Không thể lưu thông tin người dùng.';
      toast.error('Thao tác thất bại', message);
    }
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title={isEditing ? 'Chỉnh sửa Tài khoản Người dùng' : 'Tạo Người dùng Nền tảng'}
      description={
        isEditing
          ? 'Cập nhật thông tin hồ sơ và phân quyền vai trò toàn cục.'
          : 'Cấp tài khoản người dùng mới kèm vai trò nền tảng và trạng thái hoạt động.'
      }
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 items-center justify-center rounded-lg border border-[#E6E9F0] bg-white px-3.5 text-[13px] font-medium text-[#182230] hover:bg-[#F2F4F7]"
          >
            Hủy
          </button>
          <button
            type="submit"
            form="user-form"
            disabled={isSubmitting}
            className="inline-flex h-9 items-center justify-center rounded-lg bg-[#4F46E5] px-4 text-[13px] font-medium text-white hover:bg-[#4338CA] disabled:opacity-60"
          >
            {isSubmitting ? 'Đang lưu...' : isEditing ? 'Lưu thay đổi' : 'Tạo người dùng'}
          </button>
        </>
      }
    >
      <form id="user-form" onSubmit={(e) => void handleSubmit(onSubmit)(e)} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="user-fullname"
              className="mb-1.5 block text-[13px] font-medium text-[#182230]"
            >
              Họ và tên <span className="text-rose-500">*</span>
            </label>
            <input
              id="user-fullname"
              type="text"
              placeholder="Linh Nguyen"
              {...register('fullName')}
              className="h-9 w-full rounded-lg border border-[#E6E9F0] px-3 text-[13px] text-[#182230] focus:border-[#4F46E5] focus:outline-none"
            />
            {errors.fullName && (
              <p className="mt-1 text-[12px] text-rose-600">{errors.fullName.message}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="user-username"
              className="mb-1.5 block text-[13px] font-medium text-[#182230]"
            >
              Tên đăng nhập <span className="text-rose-500">*</span>
            </label>
            <input
              id="user-username"
              type="text"
              disabled={isEditing}
              placeholder="linh.nguyen"
              {...register('username')}
              className="h-9 w-full rounded-lg border border-[#E6E9F0] px-3 font-mono text-[13px] text-[#182230] focus:border-[#4F46E5] focus:outline-none disabled:bg-[#F7F8FC] disabled:text-[#667085]"
            />
            {errors.username && (
              <p className="mt-1 text-[12px] text-rose-600">{errors.username.message}</p>
            )}
          </div>
        </div>

        <div>
          <label
            htmlFor="user-email"
            className="mb-1.5 block text-[13px] font-medium text-[#182230]"
          >
            Email công việc <span className="text-rose-500">*</span>
          </label>
          <input
            id="user-email"
            type="email"
            disabled={isEditing}
            placeholder="linh.nguyen@devflow.io"
            {...register('email')}
            className="h-9 w-full rounded-lg border border-[#E6E9F0] px-3 text-[13px] text-[#182230] focus:border-[#4F46E5] focus:outline-none disabled:bg-[#F7F8FC] disabled:text-[#667085]"
          />
          {errors.email && (
            <p className="mt-1 text-[12px] text-rose-600">{errors.email.message}</p>
          )}
        </div>

        {!isEditing && (
          <div>
            <label
              htmlFor="user-password"
              className="mb-1.5 block text-[13px] font-medium text-[#182230]"
            >
              Mật khẩu khởi tạo <span className="text-rose-500">*</span>
            </label>
            <input
              id="user-password"
              type="password"
              placeholder="Tối thiểu 8 ký tự gồm chữ hoa và ký tự đặc biệt"
              {...register('password')}
              className="h-9 w-full rounded-lg border border-[#E6E9F0] px-3 text-[13px] text-[#182230] focus:border-[#4F46E5] focus:outline-none"
            />
            {errors.password ? (
              <p className="mt-1 text-[12px] text-rose-600">{errors.password.message}</p>
            ) : (
              <p className="mt-1 text-[11px] text-[#667085]">
                Yêu cầu gồm chữ hoa, chữ thường, chữ số và ký tự đặc biệt.
              </p>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="user-role"
              className="mb-1.5 block text-[13px] font-medium text-[#182230]"
            >
              Vai trò nền tảng
            </label>
            <select
              id="user-role"
              {...register('role')}
              className="h-9 w-full rounded-lg border border-[#E6E9F0] bg-white px-3 text-[13px] text-[#182230] focus:border-[#4F46E5] focus:outline-none"
            >
              {USER_ROLES.map((r) => (
                <option key={r} value={r}>
                  {getStatusLabel(r)}
                </option>
              ))}
            </select>
          </div>

          {!isEditing ? (
            <div>
              <label
                htmlFor="user-status"
                className="mb-1.5 block text-[13px] font-medium text-[#182230]"
              >
                Trạng thái ban đầu
              </label>
              <select
                id="user-status"
                {...register('status')}
                className="h-9 w-full rounded-lg border border-[#E6E9F0] bg-white px-3 text-[13px] text-[#182230] focus:border-[#4F46E5] focus:outline-none"
              >
                {USER_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {getStatusLabel(s)}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div>
              <label
                htmlFor="user-phone"
                className="mb-1.5 block text-[13px] font-medium text-[#182230]"
              >
                Số điện thoại
              </label>
              <input
                id="user-phone"
                type="text"
                placeholder="+84 908 412 889"
                {...register('phoneNumber')}
                className="h-9 w-full rounded-lg border border-[#E6E9F0] px-3 text-[13px] text-[#182230] focus:border-[#4F46E5] focus:outline-none"
              />
              {errors.phoneNumber && (
                <p className="mt-1 text-[12px] text-rose-600">{errors.phoneNumber.message}</p>
              )}
            </div>
          )}
        </div>

        {!isEditing && (
          <div>
            <label
              htmlFor="user-phone-create"
              className="mb-1.5 block text-[13px] font-medium text-[#182230]"
            >
              Số điện thoại
            </label>
            <input
              id="user-phone-create"
              type="text"
              placeholder="+84 908 412 889"
              {...register('phoneNumber')}
              className="h-9 w-full rounded-lg border border-[#E6E9F0] px-3 text-[13px] text-[#182230] focus:border-[#4F46E5] focus:outline-none"
            />
            {errors.phoneNumber && (
              <p className="mt-1 text-[12px] text-rose-600">{errors.phoneNumber.message}</p>
            )}
          </div>
        )}
      </form>
    </ModalDialog>
  );
}
