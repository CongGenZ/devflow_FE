import { Archive, ArchiveRestore, Pencil, Trash2 } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import type { ActionMenuItem } from '@/components/common/ActionMenu';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { useProjectAccess } from '@/hooks/useProjectAccess';
import { useToast } from '@/hooks/useToast';
import { normalizeAxiosError } from '@/services/httpClient';
import { projectService } from '@/services/projectService';
import type { ProjectSummary } from '@/types/project';
import { ProjectFormModal } from './ProjectFormModal';

type Pending = { project: ProjectSummary; kind: 'archive' | 'delete' };

/** Edit, archive and delete flows shared by the project list and the project header. */
export function useProjectActions(options: { onDeleted?: () => void } = {}) {
  const toast = useToast();
  const accessOf = useProjectAccess();
  const [form, setForm] = useState<{ project: ProjectSummary | null } | null>(null);
  const [pending, setPending] = useState<Pending | null>(null);
  const [busy, setBusy] = useState(false);

  const restore = async (project: ProjectSummary) => {
    try {
      await projectService.setStatus(project.id, 'ACTIVE');
      toast.success('Đã khôi phục dự án', project.name);
    } catch (err) {
      toast.error('Không thể khôi phục', normalizeAxiosError(err).message);
    }
  };

  const menuItems = (project: ProjectSummary): ActionMenuItem[] => {
    const access = accessOf(project);
    const items: ActionMenuItem[] = [];
    if (access.canManage) {
      items.push({
        id: 'edit',
        label: 'Chỉnh sửa',
        icon: <Pencil className="h-3.5 w-3.5" />,
        onClick: () => setForm({ project }),
      });
      items.push(
        project.status === 'ARCHIVED'
          ? { id: 'restore', label: 'Khôi phục', icon: <ArchiveRestore className="h-3.5 w-3.5" />, onClick: () => void restore(project) }
          : { id: 'archive', label: 'Lưu trữ', icon: <Archive className="h-3.5 w-3.5" />, onClick: () => setPending({ project, kind: 'archive' }) },
      );
    }
    if (access.canAdminister) {
      items.push({
        id: 'delete',
        label: 'Xóa dự án',
        icon: <Trash2 className="h-3.5 w-3.5" />,
        danger: true,
        onClick: () => setPending({ project, kind: 'delete' }),
      });
    }
    return items;
  };

  const confirm = async () => {
    if (!pending) return;
    const { project, kind } = pending;
    setBusy(true);
    try {
      if (kind === 'delete') {
        await projectService.remove(project.id);
        toast.success('Đã xóa dự án', project.name);
        options.onDeleted?.();
      } else {
        await projectService.setStatus(project.id, 'ARCHIVED');
        toast.success('Đã lưu trữ dự án', project.name);
      }
      setPending(null);
    } catch (err) {
      toast.error('Thao tác thất bại', normalizeAxiosError(err).message);
    } finally {
      setBusy(false);
    }
  };

  const dialogs: ReactNode = (
    <>
      <ProjectFormModal open={form !== null} project={form?.project} onClose={() => setForm(null)} />
      <ConfirmDialog
        open={pending !== null}
        loading={busy}
        onClose={() => setPending(null)}
        onConfirm={confirm}
        variant={pending?.kind === 'delete' ? 'danger' : 'primary'}
        title={pending ? `${pending.kind === 'delete' ? 'Xóa' : 'Lưu trữ'} dự án ${pending.project.name}?` : ''}
        description={
          pending?.kind === 'delete'
            ? `Dự án cùng ${pending.project.stats.total} công việc, bình luận, tệp đính kèm và lịch sử sẽ bị xóa vĩnh viễn. Không thể hoàn tác.`
            : 'Dự án chuyển sang chế độ chỉ đọc và bị ẩn khỏi danh sách mặc định. Bạn có thể khôi phục sau.'
        }
        confirmLabel={pending?.kind === 'delete' ? 'Xóa vĩnh viễn' : 'Lưu trữ'}
      />
    </>
  );

  return { menuItems, openCreate: () => setForm({ project: null }), openEdit: (project: ProjectSummary) => setForm({ project }), dialogs };
}
