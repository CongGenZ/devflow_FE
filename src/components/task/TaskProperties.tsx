import { useEffect, useState, type ReactNode } from 'react';
import { controlClass } from '@/components/common/FormField';
import { TASK_PRIORITIES, TASK_PRIORITY_META, TASK_STATUS_META, TASK_STATUSES } from '@/constants/project';
import type { Person } from '@/types/project';
import type { Task, TaskPatch, TaskPriority, TaskStatus } from '@/types/task';
import { formatDateTime } from '@/utils/format';
import { LabelPicker } from './LabelPicker';
import { PriorityIcon, StatusIcon } from './TaskIndicators';

interface TaskPropertiesProps {
  task: Task;
  members: Person[];
  canEdit: boolean;
  onChange: (patch: TaskPatch) => void;
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[112px_minmax(0,1fr)] items-center gap-2">
      <dt className="text-[12px] text-[#667085]">{label}</dt>
      <dd className="min-w-0 text-[13px] text-[#182230]">{children}</dd>
    </div>
  );
}

interface DateInputProps {
  label: string;
  value: string | null;
  min: string | null;
  max: string | null;
  disabled: boolean;
  onCommit: (value: string | null) => void;
}

/** Saves once the date is complete; typing a year fires change events with partial values. */
function DateInput({ label, value, min, max, disabled, onCommit }: DateInputProps) {
  const [draft, setDraft] = useState(value ?? '');
  useEffect(() => setDraft(value ?? ''), [value]);

  const isComplete = (next: string) => next === '' || next >= '2000';
  const commit = (next: string) => {
    if (isComplete(next) && next !== (value ?? '')) onCommit(next || null);
  };

  return (
    <input
      type="date"
      aria-label={label}
      disabled={disabled}
      value={draft}
      min={min ?? undefined}
      max={max ?? undefined}
      onChange={(e) => {
        setDraft(e.target.value);
        if (e.target.value) commit(e.target.value);
      }}
      onBlur={(e) => {
        commit(e.target.value);
        if (!isComplete(e.target.value)) setDraft(value ?? '');
      }}
      className={controlClass}
    />
  );
}

export function TaskProperties({ task, members, canEdit, onChange }: TaskPropertiesProps) {
  const dateInput = (label: string, key: 'startDate' | 'dueDate') => (
    <DateInput
      key={`${task.id}-${key}`}
      label={label}
      disabled={!canEdit}
      value={task[key]}
      min={key === 'dueDate' ? task.startDate : null}
      max={key === 'startDate' ? task.dueDate : null}
      onCommit={(value) => onChange({ [key]: value })}
    />
  );

  return (
    <dl className="space-y-2.5">
      <Row label="Trạng thái">
        <div className="flex items-center gap-2">
          <StatusIcon status={task.status} />
          <select aria-label="Trạng thái" disabled={!canEdit} value={task.status} onChange={(e) => onChange({ status: e.target.value as TaskStatus })} className={controlClass}>
            {TASK_STATUSES.map((s) => (
              <option key={s} value={s}>
                {TASK_STATUS_META[s].label}
              </option>
            ))}
          </select>
        </div>
      </Row>
      <Row label="Độ ưu tiên">
        <div className="flex items-center gap-2">
          <PriorityIcon priority={task.priority} />
          <select aria-label="Độ ưu tiên" disabled={!canEdit} value={task.priority} onChange={(e) => onChange({ priority: e.target.value as TaskPriority })} className={controlClass}>
            {TASK_PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {TASK_PRIORITY_META[p].label}
              </option>
            ))}
          </select>
        </div>
      </Row>
      <Row label="Người thực hiện">
        <select aria-label="Người thực hiện" disabled={!canEdit} value={task.assigneeId ?? ''} onChange={(e) => onChange({ assigneeId: e.target.value || null })} className={controlClass}>
          <option value="">Chưa giao</option>
          {task.assignee && !members.some((m) => m.id === task.assigneeId) && <option value={task.assignee.id}>{task.assignee.fullName}</option>}
          {members.map((m) => (
            <option key={m.id} value={m.id}>
              {m.fullName}
            </option>
          ))}
        </select>
      </Row>
      <Row label="Ngày bắt đầu">{dateInput('Ngày bắt đầu', 'startDate')}</Row>
      <Row label="Hạn hoàn thành">{dateInput('Hạn hoàn thành', 'dueDate')}</Row>
      <div className="space-y-1.5 pt-1">
        <dt className="text-[12px] text-[#667085]">Nhãn</dt>
        <dd>
          <LabelPicker value={task.labels} disabled={!canEdit} onChange={(labels) => onChange({ labels })} />
        </dd>
      </div>
      <div className="space-y-2 border-t border-[#E6E9F0] pt-3">
        <Row label="Người tạo">{task.creator?.fullName ?? '—'}</Row>
        <Row label="Ngày tạo">{formatDateTime(task.createdAt)}</Row>
        <Row label="Cập nhật">{formatDateTime(task.updatedAt)}</Row>
        {task.completedAt && <Row label="Hoàn thành">{formatDateTime(task.completedAt)}</Row>}
      </div>
    </dl>
  );
}
