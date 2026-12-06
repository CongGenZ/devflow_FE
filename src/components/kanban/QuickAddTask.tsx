import { useState } from 'react';
import { Button } from '@/components/common/Button';
import { textareaClass } from '@/components/common/FormField';

interface QuickAddTaskProps {
  onCreate: (title: string) => Promise<boolean>;
  onClose: () => void;
  onOpenFullForm: () => void;
}

/** Inline composer at the bottom of a column; stays open so several tasks can be typed in a row. */
export function QuickAddTask({ onCreate, onClose, onOpenFullForm }: QuickAddTaskProps) {
  const [title, setTitle] = useState('');
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    if (!title.trim() || saving) return;
    setSaving(true);
    if (await onCreate(title.trim())) setTitle('');
    setSaving(false);
  };

  return (
    <div className="space-y-2">
      <textarea
        autoFocus
        rows={2}
        maxLength={200}
        value={title}
        aria-label="Tên công việc mới"
        placeholder="Tên công việc..."
        className={textareaClass}
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            void submit();
          } else if (e.key === 'Escape') onClose();
        }}
      />
      <div className="flex items-center gap-1.5">
        <Button size="sm" variant="primary" disabled={!title.trim() || saving} onClick={() => void submit()}>
          Thêm
        </Button>
        <Button size="sm" variant="ghost" onClick={onClose}>
          Hủy
        </Button>
        <button type="button" onClick={onOpenFullForm} className="ml-auto text-[12px] text-[#667085] hover:text-[#4F46E5]">
          Form đầy đủ
        </button>
      </div>
    </div>
  );
}
