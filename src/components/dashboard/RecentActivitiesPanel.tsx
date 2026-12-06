import { Tooltip } from 'antd';
import {
  Building2,
  KeyRound,
  RefreshCw,
  ShieldAlert,
  UserPlus,
  UsersRound,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { EmptyState } from '@/components/common/EmptyState';
import { LoadingState } from '@/components/common/LoadingState';
import { UserAvatar } from '@/components/common/UserAvatar';
import type { ActivityItem, ActivityType } from '@/types/common';
import { cn } from '@/utils/cn';
import { formatDateTime, formatRelativeTime } from '@/utils/format';

interface RecentActivitiesPanelProps {
  activities: ActivityItem[];
  loading: boolean;
  onRefresh: () => void;
}

const ACTIVITY_FILTER_TABS: Array<{ label: string; value: ActivityType | 'ALL' }> = [
  { label: 'Tất cả', value: 'ALL' },
  { label: 'Người dùng', value: 'USER_CREATED' },
  { label: 'Tổ chức', value: 'MEMBER_JOINED_ORG' },
  { label: 'Nhóm', value: 'TEAM_CREATED' },
  { label: 'Vai trò', value: 'ROLE_UPDATED' },
  { label: 'RBAC', value: 'PERMISSION_CHANGED' },
];

const ACTIVITY_BADGE: Record<
  ActivityType,
  { label: string; icon: typeof UserPlus; toneClass: string }
> = {
  USER_CREATED: {
    label: 'Tạo người dùng',
    icon: UserPlus,
    toneClass: 'text-indigo-600 bg-indigo-50 border-indigo-200',
  },
  MEMBER_JOINED_ORG: {
    label: 'Tham gia tổ chức',
    icon: Building2,
    toneClass: 'text-emerald-700 bg-emerald-50 border-emerald-200',
  },
  TEAM_CREATED: {
    label: 'Tạo nhóm',
    icon: UsersRound,
    toneClass: 'text-sky-700 bg-sky-50 border-sky-200',
  },
  ROLE_UPDATED: {
    label: 'Cập nhật vai trò',
    icon: ShieldAlert,
    toneClass: 'text-amber-800 bg-amber-50 border-amber-200',
  },
  PERMISSION_CHANGED: {
    label: 'Thay đổi quyền',
    icon: KeyRound,
    toneClass: 'text-slate-700 bg-slate-100 border-slate-200',
  },
};

export function RecentActivitiesPanel({
  activities,
  loading,
  onRefresh,
}: RecentActivitiesPanelProps) {
  const [filterType, setFilterType] = useState<ActivityType | 'ALL'>('ALL');

  const visibleActivities = useMemo(() => {
    if (filterType === 'ALL') return activities;
    return activities.filter((item) => item.type === filterType);
  }, [activities, filterType]);

  return (
    <section
      aria-labelledby="recent-activities-heading"
      className="flex flex-col overflow-hidden rounded-xl border border-[#E6E9F0] bg-white"
    >
      <div className="flex items-center justify-between gap-2 px-4 py-4 sm:px-5">
        <div>
          <h2 id="recent-activities-heading" className="text-[15px] font-semibold text-[#182230]">
            Hoạt động gần đây
          </h2>
          <p className="mt-0.5 text-[12px] text-[#667085]">
            Luồng kiểm tra định danh, tổ chức và phân quyền RBAC
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          aria-label="Làm mới danh sách hoạt động"
          title="Làm mới danh sách hoạt động"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E6E9F0] bg-white text-[#667085] transition-colors hover:bg-[#F7F8FC] hover:text-[#182230]"
        >
          <RefreshCw className={cn('h-3.5 w-3.5', loading && 'animate-spin')} />
        </button>
      </div>

      {/* Category filter strip */}
      <div className="flex items-center gap-1 overflow-x-auto border-y border-[#E6E9F0] bg-[#FCFCFD] px-4 py-2 scrollbar-thin sm:px-5">
        {ACTIVITY_FILTER_TABS.map((tab) => {
          const active = filterType === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              onClick={() => setFilterType(tab.value)}
              className={cn(
                'shrink-0 rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors',
                active
                  ? 'bg-[#4F46E5] text-white'
                  : 'text-[#667085] hover:bg-[#EEF1F6] hover:text-[#182230]',
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div className="px-4 sm:px-5">
        {loading ? (
          <LoadingState variant="list" rows={5} />
        ) : visibleActivities.length === 0 ? (
          <div className="py-6">
            <EmptyState
              title="Chưa có hoạt động phù hợp"
              description="Chưa ghi nhận sự kiện kiểm tra nào cho bộ lọc này trong không gian hiện tại."
            />
          </div>
        ) : (
          <ul className="divide-y divide-[#E6E9F0]">
            {visibleActivities.slice(0, 8).map((item) => {
              const badge = ACTIVITY_BADGE[item.type];
              const BadgeIcon = badge.icon;
              return (
                <li key={item.id} className="flex items-start gap-3 py-3.5">
                  <UserAvatar
                    name={item.actorName}
                    src={item.actorAvatarUrl}
                    size="md"
                    className="mt-0.5"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <span className="text-[13px] font-semibold text-[#182230]">
                        {item.actorName}
                      </span>
                      <Tooltip title={formatDateTime(item.timestamp)}>
                        <span className="text-[11px] text-[#667085] tabular-nums">
                          {formatRelativeTime(item.timestamp)}
                        </span>
                      </Tooltip>
                    </div>

                    <p className="mt-0.5 text-[13px] leading-[18px] text-[#475467]">
                      {item.description}
                    </p>

                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] font-medium',
                          badge.toneClass,
                        )}
                      >
                        <BadgeIcon className="h-3 w-3" aria-hidden="true" />
                        <span>{badge.label}</span>
                      </span>
                      {item.organizationName && (
                        <span className="rounded border border-[#E6E9F0] bg-[#F7F8FC] px-1.5 py-0.5 text-[10px] font-medium text-[#667085]">
                          {item.organizationName}
                        </span>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}

