import { useState } from 'react';
import { Button } from '@/components/common/Button';
import { ErrorState } from '@/components/common/ErrorState';
import { LoadingState } from '@/components/common/LoadingState';
import { UserAvatar } from '@/components/common/UserAvatar';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { useDataVersion } from '@/hooks/useDataVersion';
import { useToast } from '@/hooks/useToast';
import { normalizeAxiosError } from '@/services/httpClient';
import { taskService } from '@/services/taskService';
import type { Person } from '@/types/project';
import type { TaskComment } from '@/types/task';
import { formatDateTime, formatRelativeTime } from '@/utils/format';
import { MentionTextarea } from './MentionTextarea';

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function CommentBody({ comment, members }: { comment: TaskComment; members: Person[] }) {
  const names = members.filter((m) => comment.mentionIds.includes(m.id)).map((m) => `@${m.fullName}`);
  const parts = names.length ? comment.body.split(new RegExp(`(${names.map(escapeRegExp).join('|')})`)) : [comment.body];
  return (
    <p className="whitespace-pre-wrap break-words text-[13px] leading-5 text-[#182230]">
      {parts.map((part, index) =>
        names.includes(part) ? (
          <span key={index} className="rounded bg-indigo-50 px-0.5 font-medium text-[#4338CA]">
            {part}
          </span>
        ) : (
          part
        ),
      )}
    </p>
  );
}

export function TaskComments({ taskId, members, canComment }: { taskId: string; members: Person[]; canComment: boolean }) {
  const toast = useToast();
  const version = useDataVersion();
  const { data, loading, error, reload } = useAsyncResource(() => taskService.listComments(taskId), [taskId, version]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);

  const submit = async () => {
    if (!draft.trim() || sending) return;
    setSending(true);
    try {
      const mentionIds = members.filter((m) => draft.includes(`@${m.fullName}`)).map((m) => m.id);
      await taskService.addComment(taskId, draft, mentionIds);
      setDraft('');
    } catch (err) {
      toast.error('Không thể gửi bình luận', normalizeAxiosError(err).message);
    } finally {
      setSending(false);
    }
  };

  if (error) return <ErrorState message={error} onRetry={() => void reload()} />;
  if (loading && !data) return <LoadingState variant="list" rows={2} />;

  return (
    <div className="space-y-4">
      {data && data.length > 0 ? (
        <ul className="space-y-4">
          {data.map((comment) => {
            const author = comment.author?.fullName ?? 'Người dùng đã rời';
            return (
              <li key={comment.id} className="flex items-start gap-2.5">
                <UserAvatar name={author} src={comment.author?.avatarUrl} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="text-[13px]">
                    <span className="font-medium text-[#182230]">{author}</span>
                    <time dateTime={comment.createdAt} title={formatDateTime(comment.createdAt)} className="ml-2 text-[12px] text-[#98A2B3]">
                      {formatRelativeTime(comment.createdAt)}
                    </time>
                  </p>
                  <CommentBody comment={comment} members={members} />
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-[13px] text-[#667085]">Chưa có bình luận nào.</p>
      )}

      {canComment && (
        <div className="space-y-2">
          <MentionTextarea value={draft} onChange={setDraft} onSubmit={() => void submit()} members={members} />
          <div className="flex items-center justify-between gap-3">
            <span className="text-[12px] text-[#98A2B3]">Ctrl + Enter để gửi</span>
            <Button variant="primary" size="sm" disabled={!draft.trim() || sending} onClick={() => void submit()}>
              {sending ? 'Đang gửi...' : 'Bình luận'}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
