import { cn } from '@/utils/cn';
import { getInitials } from '@/utils/format';

const AVATAR_TONES = [
  'bg-indigo-50 text-indigo-700 border-indigo-200',
  'bg-slate-100 text-slate-700 border-slate-200',
  'bg-sky-50 text-sky-700 border-sky-200',
  'bg-emerald-50 text-emerald-700 border-emerald-200',
  'bg-amber-50 text-amber-800 border-amber-200',
  'bg-violet-50 text-violet-700 border-violet-200',
];

function getToneClass(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) % AVATAR_TONES.length;
  }
  return AVATAR_TONES[Math.abs(hash) % AVATAR_TONES.length];
}

interface UserAvatarProps {
  name: string;
  src?: string | null;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<UserAvatarProps['size']>, string> = {
  xs: 'h-6 w-6 text-[10px]',
  sm: 'h-7 w-7 text-[11px]',
  md: 'h-8 w-8 text-[12px]',
  lg: 'h-10 w-10 text-[13px]',
};

export function UserAvatar({ name, src, size = 'md', className }: UserAvatarProps) {
  if (src) {
    return (
      <img
        src={src}
        alt={name}
        className={cn(
          'shrink-0 rounded-full border border-[#E6E9F0] object-cover',
          SIZE_CLASSES[size],
          className,
        )}
      />
    );
  }

  return (
    <span
      title={name}
      aria-label={name}
      className={cn(
        'inline-flex shrink-0 select-none items-center justify-center rounded-full border font-semibold tracking-tight',
        SIZE_CLASSES[size],
        getToneClass(name),
        className,
      )}
    >
      {getInitials(name)}
    </span>
  );
}

