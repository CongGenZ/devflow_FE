import { useRef, useState, type KeyboardEvent } from 'react';
import { textareaClass } from '@/components/common/FormField';
import { UserAvatar } from '@/components/common/UserAvatar';
import type { Person } from '@/types/project';
import { cn } from '@/utils/cn';
import { normalizeText } from '@/utils/task';

interface MentionTextareaProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  members: Person[];
}

/** Text typed after the last "@" before the caret, if it can still be a name being typed. */
function activeMention(text: string, caret: number): { start: number; term: string } | null {
  const start = text.lastIndexOf('@', caret - 1);
  if (start === -1 || (start > 0 && !/\s/.test(text[start - 1]))) return null;
  const term = text.slice(start + 1, caret);
  return term.length > 30 || term.includes('\n') ? null : { start, term };
}

export function MentionTextarea({ value, onChange, onSubmit, members }: MentionTextareaProps) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const [caret, setCaret] = useState(0);
  const [highlight, setHighlight] = useState(0);
  const [dismissed, setDismissed] = useState(-1);

  const mention = activeMention(value, caret);
  const matches =
    mention && mention.start !== dismissed
      ? members.filter((m) => normalizeText(m.fullName).includes(normalizeText(mention.term))).slice(0, 5)
      : [];
  const active = Math.min(highlight, matches.length - 1);

  const pick = (person: Person) => {
    if (!mention) return;
    const inserted = `@${person.fullName} `;
    const next = value.slice(0, mention.start) + inserted + value.slice(caret);
    const position = mention.start + inserted.length;
    onChange(next);
    setCaret(position);
    setDismissed(mention.start);
    requestAnimationFrame(() => {
      ref.current?.focus();
      ref.current?.setSelectionRange(position, position);
    });
  };

  const handleKey = (event: KeyboardEvent) => {
    if (matches.length > 0) {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        const step = event.key === 'ArrowDown' ? 1 : -1;
        setHighlight((active + step + matches.length) % matches.length);
        return;
      }
      if (event.key === 'Enter' || event.key === 'Tab') {
        event.preventDefault();
        pick(matches[active]);
        return;
      }
      if (event.key === 'Escape') {
        event.preventDefault();
        event.nativeEvent.preventDefault();
        setDismissed(mention?.start ?? -1);
        return;
      }
    }
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      onSubmit();
    }
  };

  return (
    <div className="relative">
      <textarea
        ref={ref}
        rows={3}
        value={value}
        aria-label="Viết bình luận"
        placeholder="Viết bình luận, gõ @ để nhắc thành viên"
        className={textareaClass}
        onChange={(e) => {
          onChange(e.target.value);
          setCaret(e.target.selectionStart);
          setHighlight(0);
          if (!e.target.value.includes('@')) setDismissed(-1);
        }}
        onSelect={(e) => setCaret(e.currentTarget.selectionStart)}
        onKeyDown={handleKey}
      />
      {matches.length > 0 && (
        <ul role="listbox" aria-label="Gợi ý thành viên" className="absolute bottom-full left-0 z-20 mb-1 w-64 rounded-lg border border-[#E6E9F0] bg-white p-1 shadow-lg shadow-slate-900/5">
          {matches.map((m, index) => (
            <li key={m.id} role="option" aria-selected={index === active}>
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  pick(m);
                }}
                className={cn('flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[13px]', index === active ? 'bg-indigo-50' : 'hover:bg-[#F7F8FC]')}
              >
                <UserAvatar name={m.fullName} src={m.avatarUrl} size="xs" />
                <span className="truncate">{m.fullName}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
