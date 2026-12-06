import { zodResolver } from '@hookform/resolvers/zod';
import { KeyRound, Server, Shield, UserCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { AvatarPicker, type AvatarChange } from '@/components/common/AvatarPicker';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge, getStatusLabel } from '@/components/common/StatusBadge';
import { UserAvatar } from '@/components/common/UserAvatar';
import { useAppContext } from '@/hooks/useAppContext';
import { useToast } from '@/hooks/useToast';
import { API_CONFIG } from '@/services/apiConfig';
import { authService } from '@/services/authService';
import { normalizeAxiosError } from '@/services/httpClient';
import { userService } from '@/services/userService';
import { changePasswordSchema, updateUserProfileSchema } from '@/utils/validation';

interface ProfileValues {
  fullName: string;
  phoneNumber?: string;
}

interface PasswordValues {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

// Users edit only their own profile details; the platform role is managed by a platform ADMIN.
const selfProfileSchema = updateUserProfileSchema.omit({ role: true, avatarUrl: true });

export function SettingsPage() {
  const toast = useToast();
  const { currentUser, refreshCurrentUser, bumpDataVersion } = useAppContext();

  const [avatarChange, setAvatarChange] = useState<AvatarChange>({ type: 'keep' });

  const profileForm = useForm<ProfileValues>({
    resolver: zodResolver(selfProfileSchema),
    defaultValues: {
      fullName: currentUser?.fullName ?? '',
      phoneNumber: currentUser?.phoneNumber ?? '',
    },
  });

  const passwordForm = useForm<PasswordValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  });

  useEffect(() => {
    if (currentUser) {
      profileForm.reset({
        fullName: currentUser.fullName,
        phoneNumber: currentUser.phoneNumber ?? '',
      });
    }
  }, [currentUser, profileForm]);

  const handleProfileSave = async (values: ProfileValues) => {
    if (!currentUser) return;
    try {
      // Upload first: if the image is rejected, nothing is saved and the form stays as it is.
      if (avatarChange.type === 'upload') {
        await userService.uploadAvatar(currentUser.id, avatarChange.file);
        setAvatarChange({ type: 'keep' });
      }
      await userService.updateUserProfile(currentUser.id, {
        fullName: values.fullName,
        phoneNumber: values.phoneNumber,
        // Omitted keeps the current avatar; an empty string clears it.
        avatarUrl: avatarChange.type === 'remove' ? '' : undefined,
      });
      setAvatarChange({ type: 'keep' });
      await refreshCurrentUser();
      bumpDataVersion();
      toast.success('Đã cập nhật hồ sơ', 'Thông tin tài khoản của bạn đã được lưu.');
    } catch (err) {
      toast.error('Cập nhật hồ sơ thất bại', normalizeAxiosError(err).message);
    }
  };

  const handlePasswordChange = async (values: PasswordValues) => {
    try {
      await authService.changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      passwordForm.reset();
      toast.success(
        'Đã cập nhật mật khẩu',
        'Tất cả các phiên refresh token trước đó đã được xoay vòng bảo mật.',
      );
    } catch (err) {
      toast.error('Không thể cập nhật mật khẩu', normalizeAxiosError(err).message);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Cài đặt"
        description="Quản lý hồ sơ đã xác thực, thông tin bảo mật và bộ điều hợp Spring Boot REST API."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Profile Form */}
        <section className="overflow-hidden rounded-xl border border-[#E6E9F0] bg-white lg:col-span-7">
          <div className="flex items-center justify-between border-b border-[#E6E9F0] px-5 py-4">
            <div className="flex items-center gap-2.5">
              <UserCheck className="h-4 w-4 text-[#4F46E5]" />
              <h2 className="text-[15px] font-semibold text-[#182230]">Hồ sơ Tài khoản</h2>
            </div>
            {currentUser && <StatusBadge status={currentUser.status} />}
          </div>

          <form
            onSubmit={(e) => void profileForm.handleSubmit(handleProfileSave)(e)}
            className="space-y-4 p-5"
          >
            {currentUser && (
              <div className="flex items-center gap-3.5 rounded-lg border border-[#E6E9F0] bg-[#F7F8FC] p-3.5">
                <UserAvatar name={currentUser.fullName} src={currentUser.avatarUrl} size="lg" />
                <div className="min-w-0">
                  <p className="truncate text-[14px] font-semibold text-[#182230]">
                    {currentUser.fullName}
                  </p>
                  <p className="truncate text-[12px] text-[#667085]">
                    {currentUser.email} · <span className="font-mono">@{currentUser.username}</span>
                  </p>
                </div>
              </div>
            )}

            {currentUser && (
              <div>
                <label
                  htmlFor="settings-role"
                  className="mb-1.5 block text-[13px] font-medium text-[#182230]"
                >
                  Vai trò nền tảng
                </label>
                <input
                  id="settings-role"
                  type="text"
                  value={getStatusLabel(currentUser.role)}
                  readOnly
                  disabled
                  className="h-9 w-full cursor-not-allowed rounded-lg border border-[#E6E9F0] bg-[#F7F8FC] px-3 text-[13px] text-[#667085]"
                />
                <p className="mt-1 text-[12px] text-[#667085]">
                  Chỉ Quản trị viên nền tảng mới có thể thay đổi vai trò.
                </p>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="settings-fullname"
                  className="mb-1.5 block text-[13px] font-medium text-[#182230]"
                >
                  Họ và tên
                </label>
                <input
                  id="settings-fullname"
                  type="text"
                  {...profileForm.register('fullName')}
                  className="h-9 w-full rounded-lg border border-[#E6E9F0] px-3 text-[13px] text-[#182230] focus:border-[#4F46E5] focus:outline-none"
                />
                {profileForm.formState.errors.fullName && (
                  <p className="mt-1 text-[12px] text-rose-600">
                    {profileForm.formState.errors.fullName.message}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="settings-phone"
                  className="mb-1.5 block text-[13px] font-medium text-[#182230]"
                >
                  Số điện thoại
                </label>
                <input
                  id="settings-phone"
                  type="text"
                  placeholder="+84 908 412 889"
                  {...profileForm.register('phoneNumber')}
                  className="h-9 w-full rounded-lg border border-[#E6E9F0] px-3 text-[13px] text-[#182230] focus:border-[#4F46E5] focus:outline-none"
                />
                {profileForm.formState.errors.phoneNumber && (
                  <p className="mt-1 text-[12px] text-rose-600">
                    {profileForm.formState.errors.phoneNumber.message}
                  </p>
                )}
              </div>
            </div>

            {currentUser && (
              <AvatarPicker
                name={currentUser.fullName}
                currentUrl={currentUser.avatarUrl}
                value={avatarChange}
                onChange={setAvatarChange}
                disabled={profileForm.formState.isSubmitting}
              />
            )}

            <div className="flex justify-end border-t border-[#E6E9F0] pt-4">
              <button
                type="submit"
                disabled={profileForm.formState.isSubmitting}
                className="inline-flex h-9 items-center justify-center rounded-lg bg-[#4F46E5] px-4 text-[13px] font-medium text-white hover:bg-[#4338CA] disabled:opacity-60"
              >
                {profileForm.formState.isSubmitting ? 'Đang lưu...' : 'Lưu hồ sơ'}
              </button>
            </div>
          </form>
        </section>

        {/* Security & Password */}
        <section className="overflow-hidden rounded-xl border border-[#E6E9F0] bg-white lg:col-span-5">
          <div className="flex items-center gap-2.5 border-b border-[#E6E9F0] px-5 py-4">
            <KeyRound className="h-4 w-4 text-[#4F46E5]" />
            <h2 className="text-[15px] font-semibold text-[#182230]">Mật khẩu & Bảo mật</h2>
          </div>

          <form
            onSubmit={(e) => void passwordForm.handleSubmit(handlePasswordChange)(e)}
            className="space-y-4 p-5"
          >
            <div>
              <label
                htmlFor="current-pw"
                className="mb-1.5 block text-[13px] font-medium text-[#182230]"
              >
                Mật khẩu hiện tại
              </label>
              <input
                id="current-pw"
                type="password"
                {...passwordForm.register('currentPassword')}
                className="h-9 w-full rounded-lg border border-[#E6E9F0] px-3 text-[13px] text-[#182230] focus:border-[#4F46E5] focus:outline-none"
              />
              {passwordForm.formState.errors.currentPassword && (
                <p className="mt-1 text-[12px] text-rose-600">
                  {passwordForm.formState.errors.currentPassword.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="new-pw"
                className="mb-1.5 block text-[13px] font-medium text-[#182230]"
              >
                Mật khẩu mới
              </label>
              <input
                id="new-pw"
                type="password"
                {...passwordForm.register('newPassword')}
                className="h-9 w-full rounded-lg border border-[#E6E9F0] px-3 text-[13px] text-[#182230] focus:border-[#4F46E5] focus:outline-none"
              />
              {passwordForm.formState.errors.newPassword && (
                <p className="mt-1 text-[12px] text-rose-600">
                  {passwordForm.formState.errors.newPassword.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="confirm-pw"
                className="mb-1.5 block text-[13px] font-medium text-[#182230]"
              >
                Xác nhận mật khẩu mới
              </label>
              <input
                id="confirm-pw"
                type="password"
                {...passwordForm.register('confirmPassword')}
                className="h-9 w-full rounded-lg border border-[#E6E9F0] px-3 text-[13px] text-[#182230] focus:border-[#4F46E5] focus:outline-none"
              />
              {passwordForm.formState.errors.confirmPassword && (
                <p className="mt-1 text-[12px] text-rose-600">
                  {passwordForm.formState.errors.confirmPassword.message}
                </p>
              )}
            </div>

            <div className="flex items-center justify-between border-t border-[#E6E9F0] pt-4">
              <span className="inline-flex items-center gap-1.5 text-[11px] text-[#667085]">
                <Shield className="h-3.5 w-3.5 text-emerald-600" />
                JWT + Xoay vòng Refresh
              </span>
              <button
                type="submit"
                disabled={passwordForm.formState.isSubmitting}
                className="inline-flex h-9 items-center justify-center rounded-lg border border-[#E6E9F0] bg-white px-3.5 text-[13px] font-medium text-[#182230] hover:bg-[#F7F8FC] disabled:opacity-60"
              >
                {passwordForm.formState.isSubmitting ? 'Đang cập nhật...' : 'Cập nhật mật khẩu'}
              </button>
            </div>
          </form>
        </section>
      </div>

      {/* API Integration Configuration */}
      <section className="overflow-hidden rounded-xl border border-[#E6E9F0] bg-white">
        <div className="flex flex-col gap-3 border-b border-[#E6E9F0] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <Server className="h-4 w-4 text-[#4F46E5]" />
            <div>
              <h2 className="text-[15px] font-semibold text-[#182230]">
                Tích hợp Spring Boot API
              </h2>
              <p className="text-[12px] text-[#667085]">
                Axios client đang cấu hình trỏ tới{' '}
                <code className="rounded bg-[#F7F8FC] px-1.5 py-0.5 font-mono text-[11px] text-[#182230]">
                  {API_CONFIG.BASE_URL}
                </code>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex h-8 items-center gap-2 rounded-lg border border-[#E6E9F0] bg-white px-3 text-[12px] font-medium text-[#182230]">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              <span>Chế độ: Backend trực tiếp</span>
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 divide-y divide-[#E6E9F0] text-[13px] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <div className="p-4">
            <p className="text-[11px] font-medium uppercase tracking-wider text-[#667085]">
              Cấu trúc phản hồi
            </p>
            <p className="mt-1 font-mono text-[12px] text-[#182230]">
              ApiResponse&lt;PageResponse&lt;T&gt;&gt;
            </p>
          </div>
          <div className="p-4">
            <p className="text-[11px] font-medium uppercase tracking-wider text-[#667085]">
              Chiến lược xác thực
            </p>
            <p className="mt-1 text-[12px] text-[#182230]">
              Bearer HS256 JWT + hàng đợi xoay vòng khi gặp 401
            </p>
          </div>
          <div className="p-4">
            <p className="text-[11px] font-medium uppercase tracking-wider text-[#667085]">
              Chính sách thời gian chờ
            </p>
            <p className="mt-1 font-mono text-[12px] text-[#182230]">
              {API_CONFIG.TIMEOUT_MS}ms · Tối đa {API_CONFIG.MAX_PAGE_SIZE} bản ghi/trang
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

