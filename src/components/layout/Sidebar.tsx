import {
  Building2,
  Check,
  ChevronsUpDown,
  FolderKanban,
  ListChecks,
  Globe,
  LayoutDashboard,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  ShieldCheck,
  UserCog,
  UsersRound,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAppContext } from '@/hooks/useAppContext';
import { usePermissions } from '@/hooks/usePermissions';
import { ROUTES, SIDEBAR_NAV_ITEMS } from '@/routes/routes';
import { cn } from '@/utils/cn';
import { getInitials } from '@/utils/format';
import { getStatusLabel } from '@/components/common/StatusBadge';
import { UserAvatar } from '@/components/common/UserAvatar';

const NAV_ICONS: Record<string, typeof LayoutDashboard> = {
  overview: LayoutDashboard,
  projects: FolderKanban,
  'my-tasks': ListChecks,
  organizations: Building2,
  teams: UsersRound,
  users: UserCog,
  roles: ShieldCheck,
  settings: Settings,
};

function DevFlowLogoMark() {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="h-7 w-7 shrink-0"
      aria-hidden="true"
    >
      <rect width="32" height="32" rx="8" fill="#4F46E5" />
      <path
        d="M9.5 10H15.75C18.9256 10 21.5 12.4624 21.5 15.5C21.5 18.5376 18.9256 21 15.75 21H9.5V10Z"
        stroke="white"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <circle cx="23" cy="10.5" r="2.1" fill="#A5B4FC" />
    </svg>
  );
}

interface SidebarContentProps {
  collapsed: boolean;
  onToggleCollapse?: () => void;
  onNavigateItem?: () => void;
  isMobile?: boolean;
  onCloseMobile?: () => void;
}

function SidebarContent({
  collapsed,
  onToggleCollapse,
  onNavigateItem,
  isMobile = false,
  onCloseMobile,
}: SidebarContentProps) {
  const {
    currentUser,
    activeWorkspaceId,
    setActiveWorkspaceId,
    activeWorkspace,
    workspaceOptions,
  } = useAppContext();
  const perms = usePermissions();

  const [wsOpen, setWsOpen] = useState(false);
  const wsRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (wsRef.current && !wsRef.current.contains(e.target as Node)) {
        setWsOpen(false);
      }
    }
    if (wsOpen) {
      document.addEventListener('mousedown', handleOutside);
    }
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [wsOpen]);

  return (
    <div className="flex h-full flex-col bg-[#0B1220] text-[#CBD5E1]">
      {/* Brand header */}
      <div
        className={cn(
          'flex h-14 shrink-0 items-center border-b border-[#1E293B]',
          collapsed ? 'justify-center px-2' : 'justify-between px-4',
        )}
      >
        <NavLink
          to={ROUTES.OVERVIEW}
          onClick={onNavigateItem}
          className="flex items-center gap-2.5 overflow-hidden"
        >
          <DevFlowLogoMark />
          {!collapsed && (
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-[15px] font-semibold tracking-[-0.02em] text-white">
                  DevFlow
                </span>
                <span className="rounded border border-[#293548] bg-[#131D31] px-1.5 py-0.5 text-[10px] font-medium text-[#94A3B8]">
                  v1.0
                </span>
              </div>
            </div>
          )}
        </NavLink>

        {isMobile ? (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Đóng thanh điều hướng"
            className="rounded-md p-1.5 text-[#94A3B8] transition-colors hover:bg-[#19253D] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        ) : (
          !collapsed &&
          onToggleCollapse && (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Thu gọn thanh bên"
              title="Thu gọn thanh bên"
              className="rounded-md p-1.5 text-[#94A3B8] transition-colors hover:bg-[#19253D] hover:text-white"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          )
        )}
      </div>

      {/* Workspace Selector */}
      <div ref={wsRef} className={cn('relative border-b border-[#1E293B] p-3', collapsed && 'px-2')}>
        <button
          type="button"
          onClick={() => setWsOpen((prev) => !prev)}
          aria-haspopup="listbox"
          aria-expanded={wsOpen}
          title={activeWorkspace ? activeWorkspace.name : 'Tất cả tổ chức (Nền tảng)'}
          className={cn(
            'flex w-full items-center rounded-lg border border-[#1E293B] bg-[#131D31] text-left transition-colors hover:border-[#334155] hover:bg-[#19253D]',
            collapsed ? 'justify-center p-2' : 'justify-between gap-2 px-2.5 py-2',
          )}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#4F46E5]/20 text-[11px] font-semibold text-indigo-300 ring-1 ring-inset ring-indigo-400/25">
              {activeWorkspace ? getInitials(activeWorkspace.name) : <Globe className="h-3.5 w-3.5" />}
            </span>
            {!collapsed && (
              <div className="min-w-0">
                <p className="truncate text-[12px] font-semibold text-white">
                  {activeWorkspace ? activeWorkspace.name : 'Tất cả tổ chức'}
                </p>
                <p className="truncate text-[11px] text-[#94A3B8]">
                  {activeWorkspace
                    ? `${activeWorkspace.memberCount} thành viên · ${activeWorkspace.teamCount} nhóm`
                    : `${workspaceOptions.length} không gian làm việc`}
                </p>
              </div>
            )}
          </div>
          {!collapsed && <ChevronsUpDown className="h-3.5 w-3.5 shrink-0 text-[#94A3B8]" />}
        </button>

        {wsOpen && (
          <div
            role="listbox"
            aria-label="Chọn không gian làm việc"
            className={cn(
              'absolute z-50 mt-1.5 w-64 rounded-xl border border-[#283548] bg-[#111A2E] p-1.5 shadow-2xl',
              collapsed ? 'left-14 top-2' : 'left-3 right-3 w-auto',
            )}
          >
            <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
              Phạm vi không gian làm việc
            </div>
            <button
              type="button"
              role="option"
              aria-selected={activeWorkspaceId === 'ALL'}
              onClick={() => {
                setActiveWorkspaceId('ALL');
                setWsOpen(false);
              }}
              className={cn(
                'flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-[12px] transition-colors',
                activeWorkspaceId === 'ALL'
                  ? 'bg-[#4F46E5]/20 text-white'
                  : 'text-[#CBD5E1] hover:bg-[#19253D]',
              )}
            >
              <span className="flex items-center gap-2 truncate">
                <Globe className="h-3.5 w-3.5 shrink-0 text-indigo-300" />
                <span className="truncate font-medium">Tất cả tổ chức</span>
              </span>
              {activeWorkspaceId === 'ALL' && <Check className="h-3.5 w-3.5 text-indigo-300" />}
            </button>

            <div className="my-1 border-t border-[#1E293B]" />

            <div className="max-h-52 space-y-0.5 overflow-y-auto sidebar-scroll">
              {workspaceOptions.map((org) => {
                const selected = activeWorkspaceId === org.id;
                return (
                  <button
                    key={org.id}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onClick={() => {
                      setActiveWorkspaceId(org.id);
                      setWsOpen(false);
                    }}
                    className={cn(
                      'flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-[12px] transition-colors',
                      selected
                        ? 'bg-[#4F46E5]/20 text-white'
                        : 'text-[#CBD5E1] hover:bg-[#19253D]',
                    )}
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-[#1E293B] text-[10px] font-semibold text-indigo-200">
                        {getInitials(org.name)}
                      </span>
                      <span className="truncate font-medium">{org.name}</span>
                    </div>
                    {selected && <Check className="h-3.5 w-3.5 shrink-0 text-indigo-300" />}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Primary Navigation */}
      <nav
        aria-label="Điều hướng thanh bên chính"
        className="flex-1 space-y-1 overflow-y-auto px-2.5 py-3 sidebar-scroll"
      >
        {!collapsed && (
          <p className="px-2.5 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.06em] text-[#64748B]">
            Quản trị Nền tảng
          </p>
        )}

        {SIDEBAR_NAV_ITEMS.filter((item) => perms.canAccessPath(item.path)).map((item) => {
          const Icon = NAV_ICONS[item.id] ?? LayoutDashboard;
          return (
            <NavLink
              key={item.id}
              to={item.path}
              end={item.path === ROUTES.OVERVIEW}
              onClick={onNavigateItem}
              title={collapsed ? item.label : undefined}
              className={({ isActive }) =>
                cn(
                  'group relative flex items-center rounded-lg text-[13px] font-medium transition-colors',
                  collapsed ? 'justify-center px-2 py-2.5' : 'gap-2.5 px-3 py-2',
                  isActive
                    ? 'bg-[#17233B] text-white'
                    : 'text-[#94A3B8] hover:bg-[#131D31] hover:text-white',
                )
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-full bg-[#4F46E5]"
                    />
                  )}
                  <Icon
                    className={cn(
                      'h-[18px] w-[18px] shrink-0 transition-colors',
                      isActive ? 'text-[#818CF8]' : 'text-[#94A3B8] group-hover:text-white',
                    )}
                    aria-hidden="true"
                  />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Expand control when collapsed */}
      {collapsed && !isMobile && onToggleCollapse && (
        <div className="flex justify-center border-t border-[#1E293B] py-2">
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label="Mở rộng thanh bên"
            title="Mở rộng thanh bên"
            className="rounded-md p-2 text-[#94A3B8] transition-colors hover:bg-[#19253D] hover:text-white"
          >
            <PanelLeftOpen className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Bottom User Profile */}
      <div className="shrink-0 border-t border-[#1E293B] p-3">
        <button
          type="button"
          onClick={() => {
            navigate(ROUTES.SETTINGS);
            onNavigateItem?.();
          }}
          title={currentUser ? `${currentUser.fullName} (${getStatusLabel(currentUser.role)})` : 'Cài đặt tài khoản'}
          className={cn(
            'flex w-full items-center rounded-lg p-1.5 text-left transition-colors hover:bg-[#131D31]',
            collapsed ? 'justify-center' : 'gap-2.5',
          )}
        >
          <UserAvatar
            name={currentUser?.fullName ?? 'Alex Mercer'}
            src={currentUser?.avatarUrl}
            size="md"
            className="border-[#334155]"
          />
          {!collapsed && currentUser && (
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-1.5">
                <p className="truncate text-[13px] font-medium text-white">
                  {currentUser.fullName}
                </p>
                <span className="shrink-0 rounded bg-[#4F46E5]/25 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-300">
                  {getStatusLabel(currentUser.role)}
                </span>
              </div>
              <p className="truncate text-[11px] text-[#94A3B8]">{currentUser.email}</p>
            </div>
          )}
        </button>
      </div>
    </div>
  );
}

export function Sidebar() {
  const {
    sidebarCollapsed,
    toggleSidebarCollapsed,
    mobileDrawerOpen,
    setMobileDrawerOpen,
  } = useAppContext();

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside
        aria-label="Thanh bên máy tính"
        className={cn(
          'hidden shrink-0 border-r border-[#1E293B] bg-[#0B1220] transition-[width] duration-200 lg:block',
          sidebarCollapsed ? 'w-[68px]' : 'w-[248px]',
        )}
      >
        <div className="sticky top-0 h-screen">
          <SidebarContent
            collapsed={sidebarCollapsed}
            onToggleCollapse={toggleSidebarCollapsed}
          />
        </div>
      </aside>

      {/* Mobile / Tablet drawer */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-[#0B1220]/50"
            onClick={() => setMobileDrawerOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full w-[264px] max-w-[85vw] shadow-2xl">
            <SidebarContent
              collapsed={false}
              isMobile
              onCloseMobile={() => setMobileDrawerOpen(false)}
              onNavigateItem={() => setMobileDrawerOpen(false)}
            />
          </aside>
        </div>
      )}
    </>
  );
}

