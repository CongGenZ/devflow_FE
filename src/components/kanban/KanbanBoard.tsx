import {
  closestCorners,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  pointerWithin,
  TouchSensor,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type DragOverEvent,
} from '@dnd-kit/core';
import { useState } from 'react';
import { BOARD_STATUSES, TASK_STATUS_META } from '@/constants/project';
import type { Task, TaskStatus } from '@/types/task';
import { KanbanCardContent } from './KanbanCard';
import { KanbanColumn } from './KanbanColumn';

interface KanbanBoardProps {
  tasks: Task[];
  canEdit: boolean;
  onMove: (taskId: string, status: TaskStatus, beforeTaskId: string | null) => void;
  onOpen: (id: string) => void;
  onQuickCreate: (status: TaskStatus, title: string) => Promise<boolean>;
  onFullCreate: (status: TaskStatus) => void;
}

/** Prefer what is under the pointer (cards before their column); fall back to proximity for keyboard drags. */
const detectCollision: CollisionDetection = (args) => {
  const hits = pointerWithin(args);
  if (hits.length === 0) return closestCorners(args);
  const cards = hits.filter((hit) => !String(hit.id).startsWith('column:'));
  return cards.length > 0 ? cards : hits;
};

export function KanbanBoard({ tasks, canEdit, onMove, onOpen, onQuickCreate, onFullCreate }: KanbanBoardProps) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [overStatus, setOverStatus] = useState<TaskStatus | null>(null);
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 6 } }),
    useSensor(KeyboardSensor, { keyboardCodes: { start: ['Space'], cancel: ['Escape'], end: ['Space', 'Enter'] } }),
  );
  const active = tasks.find((t) => t.id === activeId) ?? null;

  const reset = () => {
    setActiveId(null);
    setOverStatus(null);
  };

  const handleOver = ({ over }: DragOverEvent) => setOverStatus((over?.data.current?.status as TaskStatus) ?? null);

  const handleEnd = ({ active: dragged, over }: DragEndEvent) => {
    reset();
    const status = over?.data.current?.status as TaskStatus | undefined;
    if (!over || !status || over.id === dragged.id) return;
    const beforeId = String(over.id).startsWith('column:') ? null : String(over.id);
    onMove(String(dragged.id), status, beforeId);
  };

  const nameOf = (id: string | number) => tasks.find((t) => t.id === id)?.code ?? 'công việc';

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={detectCollision}
      onDragStart={({ active: dragged }) => setActiveId(String(dragged.id))}
      onDragOver={handleOver}
      onDragEnd={handleEnd}
      onDragCancel={reset}
      accessibility={{
        screenReaderInstructions: { draggable: 'Nhấn phím cách để nhấc công việc, dùng phím mũi tên để di chuyển, nhấn phím cách để thả, Esc để hủy.' },
        announcements: {
          onDragStart: ({ active: a }) => `Đã nhấc ${nameOf(a.id)}`,
          onDragOver: ({ over }) => (over?.data.current ? `Đang ở cột ${TASK_STATUS_META[over.data.current.status as TaskStatus].label}` : ''),
          onDragEnd: ({ active: a }) => `Đã thả ${nameOf(a.id)}`,
          onDragCancel: ({ active: a }) => `Đã hủy di chuyển ${nameOf(a.id)}`,
        },
      }}
    >
      <div className="flex h-[calc(100vh-330px)] min-h-[440px] snap-x gap-3 overflow-x-auto pb-2 scrollbar-thin sm:snap-none">
        {BOARD_STATUSES.map((status) => (
          <KanbanColumn
            key={status}
            status={status}
            tasks={tasks.filter((t) => t.status === status)}
            canEdit={canEdit}
            highlighted={activeId !== null && overStatus === status}
            onOpen={onOpen}
            onQuickCreate={onQuickCreate}
            onFullCreate={onFullCreate}
          />
        ))}
      </div>
      <DragOverlay dropAnimation={null}>
        {active && (
          <div className="w-[256px] rotate-1 cursor-grabbing rounded-lg border border-indigo-300 bg-white px-3 py-2.5 shadow-lg shadow-slate-900/10">
            <KanbanCardContent task={active} />
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
}
