import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { UserAvatar } from '@/components/common/UserAvatar';

// Keep in step with the backend limits of POST /users/{id}/avatar.
const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_SIZE_BYTES = 2 * 1024 * 1024;

export type AvatarChange = { type: 'keep' } | { type: 'upload'; file: File } | { type: 'remove' };

interface AvatarPickerProps {
  name: string;
  currentUrl: string | null;
  value: AvatarChange;
  onChange: (value: AvatarChange) => void;
  disabled?: boolean;
}

export function AvatarPicker({ name, currentUrl, value, onChange, disabled }: AvatarPickerProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const selectedFile = value.type === 'upload' ? value.file : null;

  useEffect(() => {
    if (!selectedFile) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(selectedFile);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [selectedFile]);

  const handleSelect = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    // Reset so that picking the same file again still fires onChange.
    event.target.value = '';
    if (!file) return;
    if (!ACCEPTED_TYPES.includes(file.type)) {
      setError('Chỉ chấp nhận ảnh JPEG, PNG hoặc WEBP');
      return;
    }
    if (file.size > MAX_SIZE_BYTES) {
      setError('Ảnh không được vượt quá 2 MB');
      return;
    }
    setError(null);
    onChange({ type: 'upload', file });
  };

  const handleReset = (next: AvatarChange) => {
    setError(null);
    onChange(next);
  };

  const shownUrl = value.type === 'remove' ? null : (previewUrl ?? currentUrl);

  return (
    <div>
      <span className="mb-1.5 block text-[13px] font-medium text-[#182230]">Ảnh đại diện</span>
      <div className="flex items-center gap-3.5">
        <UserAvatar name={name} src={shownUrl} size="lg" className="h-16 w-16 text-[18px]" />
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={disabled}
              onClick={() => inputRef.current?.click()}
              className="inline-flex h-9 items-center justify-center rounded-lg border border-[#E6E9F0] bg-white px-3.5 text-[13px] font-medium text-[#182230] hover:bg-[#F7F8FC] disabled:opacity-60"
            >
              Chọn ảnh
            </button>
            {value.type !== 'keep' && (
              <button
                type="button"
                disabled={disabled}
                onClick={() => handleReset({ type: 'keep' })}
                className="h-9 px-2 text-[13px] font-medium text-[#667085] hover:text-[#182230] disabled:opacity-60"
              >
                Hoàn tác
              </button>
            )}
            {value.type === 'keep' && currentUrl && (
              <button
                type="button"
                disabled={disabled}
                onClick={() => handleReset({ type: 'remove' })}
                className="h-9 px-2 text-[13px] font-medium text-rose-600 hover:text-rose-700 disabled:opacity-60"
              >
                Xoá ảnh
              </button>
            )}
          </div>
          <p className="mt-1 truncate text-[12px] text-[#667085]">
            {selectedFile
              ? `${selectedFile.name} · bấm "Lưu hồ sơ" để tải lên`
              : value.type === 'remove'
                ? 'Ảnh sẽ bị xoá khi bấm "Lưu hồ sơ"'
                : 'JPEG, PNG hoặc WEBP, tối đa 2 MB'}
          </p>
          {error && <p className="mt-1 text-[12px] text-rose-600">{error}</p>}
        </div>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_TYPES.join(',')}
        onChange={handleSelect}
        className="hidden"
      />
    </div>
  );
}
