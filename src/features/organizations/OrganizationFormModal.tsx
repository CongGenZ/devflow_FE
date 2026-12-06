import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { ModalDialog } from '@/components/common/ModalDialog';
import { useToast } from '@/hooks/useToast';
import { ApiClientError } from '@/services/httpClient';
import { organizationService } from '@/services/organizationService';
import type { Organization } from '@/types/organization';
import { slugify } from '@/utils/format';
import {
  createOrganizationSchema,
  updateOrganizationSchema,
} from '@/utils/validation';

interface OrganizationFormModalProps {
  open: boolean;
  onClose: () => void;
  organization?: Organization | null;
  /** Only platform ADMIN may change an organization's status. */
  canEditStatus?: boolean;
  onSuccess: (org: Organization) => void;
}

interface OrgFormValues {
  name: string;
  slug?: string;
  description?: string;
  logoUrl?: string;
  status: 'ACTIVE' | 'SUSPENDED';
}

export function OrganizationFormModal({
  open,
  onClose,
  organization,
  canEditStatus = false,
  onSuccess,
}: OrganizationFormModalProps) {
  const isEditing = Boolean(organization);
  const toast = useToast();

  const {
    register,
    handleSubmit,
    control,
    watch,
    setValue,
    reset,
    formState: { errors, isSubmitting, dirtyFields },
  } = useForm<OrgFormValues>({
    resolver: zodResolver(
      isEditing ? updateOrganizationSchema : createOrganizationSchema,
    ) as never,
    defaultValues: {
      name: '',
      slug: '',
      description: '',
      logoUrl: '',
      status: 'ACTIVE',
    },
  });

  useEffect(() => {
    if (!open) return;
    if (organization) {
      reset({
        name: organization.name,
        slug: organization.slug,
        description: organization.description ?? '',
        logoUrl: organization.logoUrl ?? '',
        status: organization.status,
      });
    } else {
      reset({
        name: '',
        slug: '',
        description: '',
        logoUrl: '',
        status: 'ACTIVE',
      });
    }
  }, [open, organization, reset]);

  const watchedName = watch('name');
  useEffect(() => {
    if (!isEditing && !dirtyFields.slug && watchedName) {
      setValue('slug', slugify(watchedName));
    }
  }, [watchedName, isEditing, dirtyFields.slug, setValue]);

  const onSubmit = async (values: OrgFormValues) => {
    try {
      const saved = isEditing && organization
        ? await organizationService.updateOrganization(organization.id, {
            name: values.name,
            description: values.description,
            logoUrl: values.logoUrl,
            ...(canEditStatus ? { status: values.status } : {}),
          })
        : await organizationService.createOrganization({
            name: values.name,
            slug: values.slug || undefined,
            description: values.description,
            logoUrl: values.logoUrl,
          });

      toast.success(
        isEditing ? 'Đã cập nhật tổ chức' : 'Đã tạo tổ chức',
        `${saved.name} (${saved.slug}) đã được lưu.`,
      );
      onSuccess(saved);
      onClose();
    } catch (err) {
      const message = err instanceof ApiClientError ? err.message : 'Không thể lưu tổ chức.';
      toast.error('Thao tác thất bại', message);
    }
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title={isEditing ? 'Chỉnh sửa Tổ chức' : 'Tạo Tổ chức'}
      description={
        isEditing
          ? 'Cập nhật thông tin không gian làm việc tenant và trạng thái vận hành.'
          : 'Khởi tạo một tenant tổ chức biệt lập mới trên DevFlow.'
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
            form="org-form"
            disabled={isSubmitting}
            className="inline-flex h-9 items-center justify-center rounded-lg bg-[#4F46E5] px-4 text-[13px] font-medium text-white hover:bg-[#4338CA] disabled:opacity-60"
          >
            {isSubmitting ? 'Đang lưu...' : isEditing ? 'Lưu thay đổi' : 'Tạo tổ chức'}
          </button>
        </>
      }
    >
      <form id="org-form" onSubmit={(e) => void handleSubmit(onSubmit)(e)} className="space-y-4">
        <div>
          <label htmlFor="org-name" className="mb-1.5 block text-[13px] font-medium text-[#182230]">
            Tên tổ chức <span className="text-rose-500">*</span>
          </label>
          <input
            id="org-name"
            type="text"
            placeholder="vd: Nền tảng Đám mây Nexus"
            {...register('name')}
            className="h-9 w-full rounded-lg border border-[#E6E9F0] px-3 text-[13px] text-[#182230] focus:border-[#4F46E5] focus:outline-none"
          />
          {errors.name && <p className="mt-1 text-[12px] text-rose-600">{errors.name.message}</p>}
        </div>

        <div>
          <label htmlFor="org-slug" className="mb-1.5 block text-[13px] font-medium text-[#182230]">
            Slug không gian làm việc
          </label>
          <input
            id="org-slug"
            type="text"
            disabled={isEditing}
            placeholder="nexus-cloud"
            {...register('slug')}
            className="h-9 w-full rounded-lg border border-[#E6E9F0] bg-white px-3 font-mono text-[13px] text-[#182230] focus:border-[#4F46E5] focus:outline-none disabled:bg-[#F7F8FC] disabled:text-[#667085]"
          />
          {errors.slug ? (
            <p className="mt-1 text-[12px] text-rose-600">{errors.slug.message}</p>
          ) : (
            <p className="mt-1 text-[11px] text-[#667085]">
              Định danh URL chữ thường. Tự động tạo từ tên nếu để trống.
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="org-description"
            className="mb-1.5 block text-[13px] font-medium text-[#182230]"
          >
            Mô tả
          </label>
          <textarea
            id="org-description"
            rows={3}
            placeholder="Mô tả phạm vi kỹ thuật hoặc mục đích của tổ chức..."
            {...register('description')}
            className="w-full rounded-lg border border-[#E6E9F0] px-3 py-2 text-[13px] text-[#182230] focus:border-[#4F46E5] focus:outline-none"
          />
          {errors.description && (
            <p className="mt-1 text-[12px] text-rose-600">{errors.description.message}</p>
          )}
        </div>

        {isEditing && canEditStatus && (
          <div>
            <label
              htmlFor="org-status"
              className="mb-1.5 block text-[13px] font-medium text-[#182230]"
            >
              Trạng thái vận hành
            </label>
            <Controller
              control={control}
              name="status"
              render={({ field }) => (
                <select
                  id="org-status"
                  value={field.value}
                  onChange={field.onChange}
                  className="h-9 w-full rounded-lg border border-[#E6E9F0] bg-white px-3 text-[13px] text-[#182230] focus:border-[#4F46E5] focus:outline-none"
                >
                  <option value="ACTIVE">Hoạt động</option>
                  <option value="SUSPENDED">Tạm khóa</option>
                </select>
              )}
            />
          </div>
        )}
      </form>
    </ModalDialog>
  );
}
