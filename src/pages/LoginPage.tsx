import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRight, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { LoginShowcase } from '@/components/auth/LoginShowcase';
import { ModalDialog } from '@/components/common/ModalDialog';
import { useAppContext } from '@/hooks/useAppContext';
import { useToast } from '@/hooks/useToast';
import { ROUTES } from '@/routes/routes';
import { authService } from '@/services/authService';
import { normalizeAxiosError } from '@/services/httpClient';
import { loginSchema } from '@/utils/validation';

interface LoginFormValues {
  email: string;
  password: string;
}

export function LoginPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const { login } = useAppContext();
  const [showPassword, setShowPassword] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetBusy, setResetBusy] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: 'alex.mercer@devflow.io',
      password: 'Password@123',
    },
  });

  const onSubmit = async (values: LoginFormValues) => {
    try {
      await login(values);
      toast.success('Đã đăng nhập', 'Chào mừng bạn quay lại DevFlow.');
      navigate(ROUTES.OVERVIEW);
    } catch (err) {
      toast.error('Đăng nhập thất bại', normalizeAxiosError(err).message);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetEmail.trim()) return;
    setResetBusy(true);
    try {
      await authService.forgotPassword({ email: resetEmail.trim() });
      toast.success(
        'Đã gửi liên kết đặt lại',
        'Nếu tài khoản tồn tại với email này, hướng dẫn đã được gửi đi.',
      );
      setForgotOpen(false);
      setResetEmail('');
    } catch (err) {
      toast.error('Yêu cầu thất bại', normalizeAxiosError(err).message);
    } finally {
      setResetBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-[#F7F8FC]">
      <LoginShowcase />
      <main className="flex min-h-screen flex-1 flex-col justify-center px-4 py-12 sm:px-10">
      <div className="mx-auto w-full max-w-[400px]">
        <div className="mb-6 flex items-center gap-2.5 lg:hidden">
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

        <div className="rounded-xl border border-[#E6E9F0] bg-white p-6">
          <h1 className="text-[18px] font-semibold text-[#182230]">Đăng nhập vào không gian làm việc</h1>
          <p className="mt-1 text-[13px] text-[#667085]">
            Xác thực bằng thông tin tài khoản nền tảng DevFlow của bạn.
          </p>

          <form onSubmit={(e) => void handleSubmit(onSubmit)(e)} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="login-email"
                className="mb-1.5 block text-[13px] font-medium text-[#182230]"
              >
                Email công việc
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#667085]" />
                <input
                  id="login-email"
                  type="email"
                  {...register('email')}
                  className="h-9 w-full rounded-lg border border-[#E6E9F0] pl-9 pr-3 text-[13px] text-[#182230] focus:border-[#4F46E5] focus:outline-none"
                />
              </div>
              {errors.email && (
                <p className="mt-1 text-[12px] text-rose-600">{errors.email.message}</p>
              )}
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label
                  htmlFor="login-password"
                  className="block text-[13px] font-medium text-[#182230]"
                >
                  Mật khẩu
                </label>
                <button
                  type="button"
                  onClick={() => setForgotOpen(true)}
                  className="text-[12px] font-medium text-[#4F46E5] hover:underline"
                >
                  Quên mật khẩu?
                </button>
              </div>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#667085]" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  {...register('password')}
                  className="h-9 w-full rounded-lg border border-[#E6E9F0] pl-9 pr-10 text-[13px] text-[#182230] focus:border-[#4F46E5] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  aria-pressed={showPassword}
                  className="absolute right-1 top-1 flex h-7 w-7 items-center justify-center rounded-md text-[#667085] hover:bg-[#F7F8FC] hover:text-[#182230] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#4F46E5]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1 text-[12px] text-rose-600">{errors.password.message}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-lg bg-[#4F46E5] px-4 text-[13px] font-medium text-white transition-colors hover:bg-[#4338CA] disabled:opacity-60"
            >
              <span>{isSubmitting ? 'Đang đăng nhập...' : 'Đăng nhập'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </div>
        <p className="mt-6 text-center text-[12px] text-[#667085] lg:text-left">
          Chưa có tài khoản? Liên hệ quản trị viên tổ chức của bạn.
        </p>
      </div>
      </main>

      <ModalDialog
        open={forgotOpen}
        onClose={() => setForgotOpen(false)}
        title="Đặt lại mật khẩu"
        description="Nhập email tài khoản của bạn để nhận liên kết đặt lại mật khẩu dùng một lần."
        size="sm"
      >
        <form onSubmit={(e) => void handleForgotSubmit(e)} className="space-y-4">
          <div>
            <label htmlFor="reset-email" className="mb-1.5 block text-[13px] font-medium text-[#182230]">
              Địa chỉ email
            </label>
            <input
              id="reset-email"
              type="email"
              required
              value={resetEmail}
              onChange={(e) => setResetEmail(e.target.value)}
              placeholder="alex.mercer@devflow.io"
              className="h-9 w-full rounded-lg border border-[#E6E9F0] px-3 text-[13px] text-[#182230] focus:border-[#4F46E5] focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setForgotOpen(false)}
              className="inline-flex h-9 items-center rounded-lg border border-[#E6E9F0] bg-white px-3.5 text-[13px] font-medium text-[#182230] hover:bg-[#F7F8FC]"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={resetBusy}
              className="inline-flex h-9 items-center rounded-lg bg-[#4F46E5] px-4 text-[13px] font-medium text-white hover:bg-[#4338CA] disabled:opacity-60"
            >
              {resetBusy ? 'Đang gửi...' : 'Gửi liên kết đặt lại'}
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}

