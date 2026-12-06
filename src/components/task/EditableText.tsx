import { useEffect, useState } from 'react';
import { Button } from '@/components/common/Button';
import { controlClass, textareaClass } from '@/components/common/FormField';
import { cn } from '@/utils/cn';

interface EditableTextProps {
  value: string;
  label: string;
  placeholder?: string;
  multiline?: boolean;
  required?: boolean;
  maxLength: number;
  disabled?: boolean;
  displayClass?: string;
  /** Resolves false when saving failed, which keeps the editor open. */
  onSave: (value: string) => Promise<boolean>;
}

/** Click-to-edit text used for inline editing in the task drawer. */
export function EditableText({ value, label, placeholder, multiline, required, maxLength, disabled, displayClass, onSave }: EditableTextProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!editing) setDraft(value);
  }, [value, editing]);

  const invalid = required && !draft.trim();

  const save = async () => {
    if (invalid || saving) return;
    setSaving(true);
    const ok = await onSave(draft.trim());
    setSaving(false);
    if (ok) setEditing(false);
  };

  if (!editing) {
    const content = value || <span className="text-[#98A2B3]">{placeholder}</span>;
    if (disabled) return <div className={cn('whitespace-pre-wrap break-words', displayClass)}>{content}</div>;
    return (
      <button
        type="button"
        onClick={() => setEditing(true)}
        title={`Sửa ${label.toLowerCase()}`}
        className={cn('-mx-2 block w-[calc(100%+16px)] whitespace-pre-wrap break-words rounded-lg px-2 py-1 text-left hover:bg-[#F7F8FC]', displayClass)}
      >
        {content}
      </button>
    );
  }

  const shared = {
    autoFocus: true,
    value: draft,
    maxLength,
    'aria-label': label,
    'aria-invalid': invalid,
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.nativeEvent.preventDefault();
        setEditing(false);
      } else if (e.key === 'Enter' && (!multiline || e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        void save();
      }
    },
  };

  return (
    <div className="space-y-2">
      {multiline ? (
        <textarea rows={5} className={textareaClass} onChange={(e) => setDraft(e.target.value)} {...shared} />
      ) : (
        <input className={controlClass} onChange={(e) => setDraft(e.target.value)} {...shared} />
      )}
      {invalid && <p className="text-[12px] text-rose-600">{label} là bắt buộc</p>}
      <div className="flex gap-2">
        <Button size="sm" variant="primary" disabled={invalid || saving} onClick={() => void save()}>
          {saving ? 'Đang lưu...' : 'Lưu'}
        </Button>
        <Button size="sm" onClick={() => setEditing(false)}>
          Hủy
        </Button>
      </div>
    </div>
  );
}
