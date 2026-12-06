import { Download, Paperclip, Trash2 } from 'lucide-react';
import { useRef, useState, type ChangeEvent } from 'react';
import { Button } from '@/components/common/Button';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { ErrorState } from '@/components/common/ErrorState';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { useDataVersion } from '@/hooks/useDataVersion';
import { useToast } from '@/hooks/useToast';
import { normalizeAxiosError } from '@/services/httpClient';
import { taskService } from '@/services/taskService';
import type { TaskAttachment } from '@/types/task';
import { formatFileSize } from '@/utils/date';
import { formatRelativeTime } from '@/utils/format';

export function TaskAttachments({ taskId, canEdit }: { taskId: string; canEdit: boolean }) {
  const toast = useToast();
  const version = useDataVersion();
  const input = useRef<HTMLInputElement>(null);
  const { data, error, reload } = useAsyncResource(() => taskService.listAttachments(taskId), [taskId, version]);
  const [uploading, setUploading] = useState(false);
  const [removing, setRemoving] = useState<TaskAttachment | null>(null);

  const upload = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = '';
    if (files.length === 0) return;
    setUploading(true);
    for (const file of files) {
      try {
        await taskService.addAttachment(taskId, file);
      } catch (err) {
        toast.error('Không thể tải tệp lên', normalizeAxiosError(err).message);
      }
    }
    setUploading(false);
  };

  const download = async (attachment: TaskAttachment) => {
    try {
      const url = URL.createObjectURL(await taskService.getAttachmentContent(attachment.id));
      const link = document.createElement('a');
      link.href = url;
      link.download = attachment.name;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      toast.error('Không thể tải xuống', normalizeAxiosError(err).message);
    }
  };

  const remove = async () => {
    if (!removing) return;
    try {
      await taskService.removeAttachment(removing.id);
      setRemoving(null);
    } catch (err) {
      toast.error('Không thể gỡ tệp', normalizeAxiosError(err).message);
    }
  };

  return (
    <section aria-label="Tệp đính kèm" className="space-y-2">
      <div className="flex items-center justify-between">
        <h3 className="text-[13px] font-semibold text-[#182230]">
          Tệp đính kèm {data && data.length > 0 && <span className="font-normal text-[#667085]">({data.length})</span>}
        </h3>
        {canEdit && (
          <>
            <input ref={input} type="file" multiple className="hidden" onChange={(e) => void upload(e)} />
            <Button size="sm" variant="ghost" disabled={uploading} onClick={() => input.current?.click()}>
              <Paperclip className="h-3.5 w-3.5" />
              {uploading ? 'Đang tải lên...' : 'Đính kèm tệp'}
            </Button>
          </>
        )}
      </div>

      {error ? (
        <ErrorState message={error} onRetry={() => void reload()} />
      ) : data && data.length > 0 ? (
        <ul className="divide-y divide-[#E6E9F0] rounded-lg border border-[#E6E9F0]">
          {data.map((file) => (
            <li key={file.id} className="flex items-center gap-3 px-3 py-2">
              <Paperclip className="h-3.5 w-3.5 shrink-0 text-[#667085]" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] text-[#182230]">{file.name}</p>
                <p className="truncate text-[12px] text-[#98A2B3]">
                  {formatFileSize(file.size)} · {file.uploadedBy?.fullName ?? '—'} · {formatRelativeTime(file.createdAt)}
                </p>
              </div>
              <Button size="sm" variant="ghost" aria-label={`Tải xuống ${file.name}`} onClick={() => void download(file)}>
                <Download className="h-3.5 w-3.5" />
              </Button>
              {canEdit && (
                <Button size="sm" variant="ghost" aria-label={`Gỡ ${file.name}`} onClick={() => setRemoving(file)}>
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-[13px] text-[#667085]">Chưa có tệp nào.{canEdit && ' Mỗi tệp tối đa 10 MB.'}</p>
      )}

      <ConfirmDialog
        open={removing !== null}
        onClose={() => setRemoving(null)}
        onConfirm={remove}
        title="Gỡ tệp đính kèm?"
        description={`Tệp “${removing?.name ?? ''}” sẽ bị xóa khỏi công việc.`}
        confirmLabel="Gỡ tệp"
      />
    </section>
  );
}
