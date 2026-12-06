import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, CheckCircle2, Eye, EyeOff, Lock, ShieldAlert } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useSearchParams } from 'react-router-dom';
import { useToast } from '@/hooks/useToast';
import { ROUTES } from '@/routes/routes';
import { authService } from '@/services/authService';
import { normalizeAxiosError } from '@/services/httpClient';
import { resetPasswordSchema } from '@/utils/validation';

interface ResetPasswordValues {
  newPassword: string;
  confirmPassword: string;
}

const inputClass =
  'h-9 w-full rounded-lg border border-[#E6E9F0] pl-9 pr-9 text-[13px] text-[#182230] focus:border-[#4F46E5] focus:outline-none';

function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col justify-center bg-[#F7F8FC] px-4 py-12">
      <div className="mx-auto w-full max-w-[400px]">
        <div className="mb-6 flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#4F46E5] font-semibold text-white">
            D
          </div>
          <div>
            <span className="text-[16px] font-semibold tracking-[-0.02em] text-[#182230]">
              DevFlow
            </span>
            <p className="text-[12px] text-[#667085]">Nền tảng Quản trị Phát triển Phần mềm</p>
          </div>
        </div>
        <div className="rounded-xl border border-[#E6E9F0] bg-white p-6">{children}</div>
        <Link
          to={ROUTES.LOGIN}
          className="mt-4 inline-flex items-center gap-1.5 text-[13px] font-medium text-[#667085] hover:text-[#182230]"
        >
          <ArrowLeft className="h-4 w-4" />
          Quay lại đăng nhập
        </Link>
      </div>
    </div>
  );
}

export function ResetPasswordPage() {
  const toast = useToast();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token')?.trim() ?? '';
  const [showPassword, setShowPassword] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [tokenInvalid, setTokenInvalid] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { newPassword: '', confirmPassword: '' },
  });

  const onSubmit = async (values: ResetPasswordValues) => {
    try {
      await authService.resetPassword({ token, newPassword: values.newPassword });
      setCompleted(true);
    } catch (err) {
      const apiError = normalizeAxiosError(err);
      if (apiError.errorCode === 'INVALID_TOKEN') {
        setTokenInvalid(true);
        return;
      }
      toast.error('Không thể đặt lại mật khẩu', apiError.message);
    }
  };

  if (!token || tokenInvalid) {
    return (
      <AuthShell>
        <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-rose-200 bg-rose-50 text-rose-600">
          <ShieldAlert className="h-5 w-5" />
        </div>
        <h1 className="mt-4 text-[18px] font-semibold text-[#182230]">
          Liên kết không hợp lệ hoặc đã hết hạn
        </h1>
        <p className="mt-1 text-[13px] text-[#667085]">
          Liên kết đặt lại mật khẩu chỉ dùng được một lần và có thời hạn. Hãy yêu cầu liên kết mới từ
          trang đăng nhập bằng mục “Quên mật khẩu?”.
        </p>
        <Link
          to={ROUTES.LOGIN}
          className="mt-5 inline-flex h-9 w-full items-center justify-center rounded-lg bg-[#4F46E5] px-4 text-[13px] font-medium text-white hover:bg-[#4338CA]"
        >
          Yêu cầu liên kết mới
        </Link>
      </AuthShell>
    );
  }

  if (completed) {
    return (
      <AuthShell>
        <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-600">
          <CheckCircle2 className="h-5 w-5" />
        </div>
        <h1 className="mt-4 text-[18px] font-semibold text-[#182230]">Đã đặt lại mật khẩu</h1>
        <p className="mt-1 text-[13px] text-[#667085]">
          Mật khẩu của bạn đã được cập nhật và mọi phiên đăng nhập cũ đã bị thu hồi. Hãy đăng nhập lại
          bằng mật khẩu mới.
        </p>
        <Link
          to={ROUTES.LOGIN}
          className="mt-5 inline-flex h-9 w-full items-center justify-center rounded-lg bg-[#4F46E5] px-4 text-[13px] font-medium text-white hover:bg-[#4338CA]"
        >
          Đến trang đăng nhập
        </Link>
      </AuthShell>
    );
  }

  const ToggleIcon = showPassword ? EyeOff : Eye;

  return (
    <AuthShell>
      <h1 className="text-[18px] font-semibold text-[#182230]">Đặt lại mật khẩu</h1>
      <p className="mt-1 text-[13px] text-[#667085]">
        Tạo mật khẩu mới cho tài khoản DevFlow của bạn.
      </p>

      <form onSubmit={(e) => void handleSubmit(onSubmit)(e)} className="mt-5 space-y-4" noValidate>
        <div>
          <label
            htmlFor="reset-new-password"
            className="mb-1.5 block text-[13px] font-medium text-[#182230]"
          >
            Mật khẩu mới
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#667085]" />
            <input
              id="reset-new-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              autoFocus
              {...register('newPassword')}
              className={inputClass}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
              className="absolute right-2.5 top-2.5 text-[#667085] hover:text-[#182230]"
            >
              <ToggleIcon className="h-4 w-4" />
            </button>
          </div>
          {errors.newPassword ? (
            <p className="mt-1 text-[12px] text-rose-600">{errors.newPassword.message}</p>
          ) : (
            <p className="mt-1 text-[12px] text-[#667085]">
              8–72 ký tự, gồm chữ hoa, chữ thường, chữ số và ký tự đặc biệt.
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="reset-confirm-password"
            className="mb-1.5 block text-[13px] font-medium text-[#182230]"
          >
            Xác nhận mật khẩu mới
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#667085]" />
            <input
              id="reset-confirm-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              {...register('confirmPassword')}
              className={inputClass}
            />
          </div>
          {errors.confirmPassword && (
            <p className="mt-1 text-[12px] text-rose-600">{errors.confirmPassword.message}</p>
          )}
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex h-9 w-full items-center justify-center rounded-lg bg-[#4F46E5] px-4 text-[13px] font-medium text-white transition-colors hover:bg-[#4338CA] disabled:opacity-60"
        >
          {isSubmitting ? 'Đang cập nhật...' : 'Đặt mật khẩu mới'}
        </button>
      </form>
    </AuthShell>
  );
}
