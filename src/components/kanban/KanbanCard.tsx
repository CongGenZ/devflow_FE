import { useDraggable, useDroppable } from '@dnd-kit/core';
import { MessageSquare, Paperclip } from 'lucide-react';
import { Assignee, DueDate, LabelChips, PriorityIcon } from '@/components/task/TaskIndicators';
import type { Task } from '@/types/task';
import { cn } from '@/utils/cn';

export function KanbanCardContent({ task }: { task: Task }) {
  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[11px] text-[#667085]">{task.code}</span>
        <PriorityIcon priority={task.priority} />
      </div>
      <p className="mt-1 line-clamp-3 text-[13px] font-medium leading-5 text-[#182230]">{task.title}</p>
      {task.labels.length > 0 && (
        <div className="mt-1.5">
          <LabelChips labels={task.labels} />
        </div>
      )}
      <div className="mt-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 text-[11px] text-[#98A2B3]">
          <DueDate task={task} short />
          {task.commentCount > 0 && (
            <span className="inline-flex items-center gap-1" title="Bình luận">
              <MessageSquare className="h-3 w-3" aria-hidden="true" />
              {task.commentCount}
            </span>
          )}
          {task.attachmentCount > 0 && (
            <span className="inline-flex items-center gap-1" title="Tệp đính kèm">
              <Paperclip className="h-3 w-3" aria-hidden="true" />
              {task.attachmentCount}
            </span>
          )}
        </div>
        <Assignee person={task.assignee} withName={false} />
      </div>
    </>
  );
}

interface KanbanCardProps {
  task: Task;
  draggable: boolean;
  onOpen: (id: string) => void;
}

export function KanbanCard({ task, draggable, onOpen }: KanbanCardProps) {
  const drag = useDraggable({ id: task.id, disabled: !draggable });
  const drop = useDroppable({ id: task.id, data: { status: task.status } });
  const showMarker = drop.isOver && !drag.isDragging;

  return (
    <li ref={drop.setNodeRef} className="relative py-1">
      {showMarker && <span aria-hidden="true" className="absolute inset-x-0 -top-px h-0.5 rounded-full bg-[#4F46E5]" />}
      <div
        ref={drag.setNodeRef}
        {...drag.attributes}
        {...drag.listeners}
        role="button"
        tabIndex={0}
        aria-disabled={false}
        aria-label={`${task.code} ${task.title}`}
        onClick={() => onOpen(task.id)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') onOpen(task.id);
          else drag.listeners?.onKeyDown?.(e);
        }}
        className={cn(
          'rounded-lg border border-[#E6E9F0] bg-white px-3 py-2.5 transition-colors hover:border-[#C7CDDA]',
          draggable ? 'cursor-grab' : 'cursor-pointer',
          drag.isDragging && 'border-dashed opacity-40',
        )}
      >
        <KanbanCardContent task={task} />
      </div>
    </li>
  );
}
