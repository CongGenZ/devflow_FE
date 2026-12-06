import { useDroppable } from '@dnd-kit/core';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { StatusIcon } from '@/components/task/TaskIndicators';
import { TASK_STATUS_META } from '@/constants/project';
import type { Task, TaskStatus } from '@/types/task';
import { cn } from '@/utils/cn';
import { KanbanCard } from './KanbanCard';
import { QuickAddTask } from './QuickAddTask';

interface KanbanColumnProps {
  status: TaskStatus;
  tasks: Task[];
  canEdit: boolean;
  /** The dragged card is over this column or one of its cards. */
  highlighted: boolean;
  onOpen: (id: string) => void;
  onQuickCreate: (status: TaskStatus, title: string) => Promise<boolean>;
  onFullCreate: (status: TaskStatus) => void;
}

export function KanbanColumn({ status, tasks, canEdit, highlighted, onOpen, onQuickCreate, onFullCreate }: KanbanColumnProps) {
  const { setNodeRef } = useDroppable({ id: `column:${status}`, data: { status } });
  const [adding, setAdding] = useState(false);
  const label = TASK_STATUS_META[status].label;

  return (
    <section
      ref={setNodeRef}
      aria-label={label}
      className={cn(
        'flex w-[272px] shrink-0 snap-start flex-col rounded-xl border bg-[#EFF1F6]/70 transition-colors',
        highlighted ? 'border-indigo-300 bg-indigo-50/60' : 'border-transparent',
      )}
    >
      <header className="flex h-10 shrink-0 items-center gap-2 px-3">
        <StatusIcon status={status} />
        <h2 className="text-[13px] font-semibold text-[#182230]">{label}</h2>
        <span className="text-[12px] tabular-nums text-[#667085]">{tasks.length}</span>
        {canEdit && (
          <button
            type="button"
            onClick={() => setAdding(true)}
            aria-label={`Thêm công việc vào ${label}`}
            className="ml-auto rounded-md p-1 text-[#667085] hover:bg-white hover:text-[#182230]"
          >
            <Plus className="h-4 w-4" />
          </button>
        )}
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-2 scrollbar-thin">
        <ul>
          {tasks.map((task) => (
            <KanbanCard key={task.id} task={task} draggable={canEdit} onOpen={onOpen} />
          ))}
        </ul>
        {tasks.length === 0 && !adding && <p className="px-1 py-3 text-center text-[12px] text-[#98A2B3]">Chưa có công việc</p>}
        {canEdit && (
          <div className="pt-1">
            {adding ? (
              <QuickAddTask
                onCreate={(title) => onQuickCreate(status, title)}
                onClose={() => setAdding(false)}
                onOpenFullForm={() => {
                  setAdding(false);
                  onFullCreate(status);
                }}
              />
            ) : (
              <button
                type="button"
                onClick={() => setAdding(true)}
                className="flex h-8 w-full items-center gap-1.5 rounded-lg px-2 text-[12px] font-medium text-[#667085] hover:bg-white hover:text-[#182230]"
              >
                <Plus className="h-3.5 w-3.5" />
                Thêm công việc
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
