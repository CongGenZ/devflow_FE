import { Tooltip } from 'antd';
import { cn } from '@/utils/cn';
import { UserAvatar } from './UserAvatar';

export interface AvatarGroupMember {
  id: string;
  name: string;
  avatarUrl?: string | null;
  roleLabel?: string;
}

interface AvatarGroupProps {
  members: AvatarGroupMember[];
  totalCount?: number;
  maxVisible?: number;
  size?: 'xs' | 'sm';
  className?: string;
}

export function AvatarGroup({
  members,
  totalCount,
  maxVisible = 3,
  size = 'sm',
  className,
}: AvatarGroupProps) {
  const visible = members.slice(0, maxVisible);
  const actualTotal = totalCount ?? members.length;
  const overflow = Math.max(0, actualTotal - visible.length);

  if (actualTotal === 0) {
    return <span className="text-[12px] text-[#667085]">Chưa có thành viên</span>;
  }

  return (
    <div className={cn('flex items-center', className)}>
      <div className="flex -space-x-2">
        {visible.map((member) => (
          <Tooltip
            key={member.id}
            title={member.roleLabel ? `${member.name} (${member.roleLabel})` : member.name}
          >
            <span className="inline-flex rounded-full ring-2 ring-white">
              <UserAvatar name={member.name} src={member.avatarUrl} size={size} />
            </span>
          </Tooltip>
        ))}
        {overflow > 0 && (
          <span
            className={cn(
              'inline-flex items-center justify-center rounded-full border border-[#E6E9F0] bg-[#F2F4F7] font-medium text-[#475467] ring-2 ring-white tabular-nums',
              size === 'xs' ? 'h-6 w-6 text-[10px]' : 'h-7 w-7 text-[11px]',
            )}
          >
            +{overflow}
          </span>
        )}
      </div>
    </div>
  );
}

