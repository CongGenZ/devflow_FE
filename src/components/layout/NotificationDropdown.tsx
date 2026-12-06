import {
  Bell,
  Building2,
  CheckCheck,
  ShieldCheck,
  UserPlus,
  UsersRound,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppContext } from '@/hooks/useAppContext';
import type { NotificationItem } from '@/types/common';
import { cn } from '@/utils/cn';
import { formatRelativeTime } from '@/utils/format';

const CATEGORY_ICON: Record<NotificationItem['category'], typeof Bell> = {
  user: UserPlus,
  organization: Building2,
  team: UsersRound,
  security: ShieldCheck,
};

export function NotificationDropdown() {
  const {
    notifications,
    unreadNotificationCount,
    markNotificationRead,
    markAllNotificationsRead,
  } = useAppContext();
  const [open, setOpen] = useState(false);
  const [filterUnread, setFilterUnread] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function handleEscape(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    if (open) {
      document.addEventListener('mousedown', handleOutside);
      document.addEventListener('keydown', handleEscape);
    }
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [open]);

  const visibleItems = filterUnread ? notifications.filter((n) => !n.read) : notifications;

  const handleSelect = async (item: NotificationItem) => {
    if (!item.read) {
      await markNotificationRead(item.id);
    }
    setOpen(false);
    if (item.targetRoute) {
      navigate(item.targetRoute);
    }
  };

  return (
    <div ref={dropdownRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={`Thông báo (${unreadNotificationCount} chưa đọc)`}
        aria-haspopup="true"
        aria-expanded={open}
        className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E6E9F0] bg-white text-[#667085] transition-colors hover:bg-[#F7F8FC] hover:text-[#182230]"
      >
        <Bell className="h-4 w-4" aria-hidden="true" />
        {unreadNotificationCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#4F46E5] px-1 text-[10px] font-semibold text-white ring-2 ring-white tabular-nums">
            {unreadNotificationCount > 9 ? '9+' : unreadNotificationCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-40 mt-2 w-[340px] overflow-hidden rounded-xl border border-[#E6E9F0] bg-white shadow-xl shadow-slate-900/10 sm:w-[380px]">
          <div className="flex items-center justify-between border-b border-[#E6E9F0] px-4 py-3">
            <div className="flex items-center gap-2">
              <h3 className="text-[13px] font-semibold text-[#182230]">Thông báo</h3>
              {unreadNotificationCount > 0 && (
                <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[11px] font-medium text-[#4F46E5] tabular-nums">
                  {unreadNotificationCount} mới
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setFilterUnread((v) => !v)}
                className={cn(
                  'rounded px-2 py-0.5 text-[11px] font-medium transition-colors',
                  filterUnread
                    ? 'bg-indigo-50 text-[#4F46E5]'
                    : 'text-[#667085] hover:bg-[#F2F4F7]',
                )}
              >
                {filterUnread ? 'Chỉ chưa đọc' : 'Tất cả'}
              </button>
              {unreadNotificationCount > 0 && (
                <button
                  type="button"
                  onClick={() => void markAllNotificationsRead()}
                  className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-[#4F46E5] transition-colors hover:bg-indigo-50"
                >
                  <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Đánh dấu đã đọc</span>
                </button>
              )}
            </div>
          </div>

          <div className="max-h-[340px] divide-y divide-[#E6E9F0] overflow-y-auto scrollbar-thin">
            {visibleItems.length === 0 ? (
              <div className="px-4 py-8 text-center text-[13px] text-[#667085]">
                {filterUnread ? 'Không có thông báo chưa đọc.' : 'Hiện chưa có thông báo nào.'}
              </div>
            ) : (
              visibleItems.map((item) => {
                const Icon = CATEGORY_ICON[item.category];
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => void handleSelect(item)}
                    className={cn(
                      'flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-[#F9FAFB]',
                      !item.read && 'bg-indigo-50/25',
                    )}
                  >
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#E6E9F0] bg-[#F7F8FC] text-[#4F46E5]">
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-[13px] font-medium text-[#182230]">
                          {item.title}
                        </p>
                        {!item.read && (
                          <span
                            className="h-2 w-2 shrink-0 rounded-full bg-[#4F46E5]"
                            aria-label="Chưa đọc"
                          />
                        )}
                      </div>
                      <p className="mt-0.5 line-clamp-2 text-[12px] leading-4 text-[#667085]">
                        {item.description}
                      </p>
                      <span className="mt-1 block text-[11px] text-[#98A2B3]">
                        {formatRelativeTime(item.createdAt)}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

