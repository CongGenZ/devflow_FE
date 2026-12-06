import {
  Building2,
  ChevronDown,
  FolderKanban,
  Globe,
  LogOut,
  Menu,
  Settings,
  ShieldCheck,
  User as UserIcon,
  UsersRound,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Breadcrumb } from '@/components/common/Breadcrumb';
import { SearchInput } from '@/components/common/SearchInput';
import { getStatusLabel } from '@/components/common/StatusBadge';
import { UserAvatar } from '@/components/common/UserAvatar';
import { useAppContext } from '@/hooks/useAppContext';
import { usePermissions } from '@/hooks/usePermissions';
import { useDebounce } from '@/hooks/useDebounce';
import { ROUTES, projectPath, resolveRouteMeta } from '@/routes/routes';
import { dashboardService, type GlobalSearchResults } from '@/services/dashboardService';
import { NotificationDropdown } from './NotificationDropdown';

export function Header() {
  const {
    currentUser,
    logout,
    activeWorkspace,
    activeWorkspaceId,
    setActiveWorkspaceId,
    setMobileDrawerOpen,
  } = useAppContext();
  const perms = usePermissions();

  const location = useLocation();
  const navigate = useNavigate();
  const routeMeta = resolveRouteMeta(location.pathname);

  const [searchTerm, setSearchTerm] = useState('');
  const debouncedQuery = useDebounce(searchTerm, 180);
  const [searchFocused, setSearchFocused] = useState(false);
  const [searchResults, setSearchResults] = useState<GlobalSearchResults>({
    organizations: [],
    teams: [],
    users: [],
    projects: [],
  });
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  const searchContainerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        searchInputRef.current?.focus();
        setSearchFocused(true);
      }
      if (event.key === 'Escape') {
        setSearchFocused(false);
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('keydown', handleShortcut);
    return () => document.removeEventListener('keydown', handleShortcut);
  }, []);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    let active = true;
    if (!debouncedQuery.trim()) {
      setSearchResults({ organizations: [], teams: [], users: [], projects: [] });
      return;
    }
    void dashboardService.globalSearch(debouncedQuery).then((res) => {
      if (active) setSearchResults(res);
    });
    return () => {
      active = false;
    };
  }, [debouncedQuery]);

  const hasResults =
    searchResults.projects.length > 0 ||
    searchResults.organizations.length > 0 ||
    searchResults.teams.length > 0 ||
    searchResults.users.length > 0;

  const showSearchPopover = searchFocused && searchTerm.trim().length > 0;

  const handleJump = (path: string) => {
    setSearchFocused(false);
    setSearchTerm('');
    navigate(path);
  };

  const handleLogout = async () => {
    setProfileMenuOpen(false);
    await logout();
    navigate(ROUTES.LOGIN);
  };

  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-[#E6E9F0] bg-white px-4 sm:px-6">
      {/* Left: Mobile Menu + Breadcrumb + Workspace context */}
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={() => setMobileDrawerOpen(true)}
          aria-label="Mở menu điều hướng"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E6E9F0] bg-white text-[#182230] transition-colors hover:bg-[#F7F8FC] lg:hidden"
        >
          <Menu className="h-4 w-4" />
        </button>

        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Breadcrumb items={routeMeta.breadcrumbs} className="hidden sm:flex" />
            <span className="text-[14px] font-semibold text-[#182230] sm:hidden">
              {routeMeta.title}
            </span>
          </div>
        </div>

        {/* Active Workspace Context Pill */}
        <div className="hidden items-center gap-1.5 rounded-md border border-[#E6E9F0] bg-[#F7F8FC] px-2 py-1 text-[11px] font-medium text-[#667085] whitespace-nowrap xl:inline-flex">
          {activeWorkspace ? (
            <>
              <Building2 className="h-3 w-3 text-[#4F46E5]" aria-hidden="true" />
              <span className="max-w-[140px] truncate text-[#182230]">{activeWorkspace.name}</span>
              <button
                type="button"
                onClick={() => setActiveWorkspaceId('ALL')}
                title="Đặt lại về tất cả không gian làm việc"
                aria-label="Xóa bộ lọc không gian làm việc"
                className="rounded p-0.5 text-[#667085] hover:bg-[#E6E9F0] hover:text-[#182230]"
              >
                <X className="h-3 w-3" />
              </button>
            </>
          ) : (
            <>
              <Globe className="h-3 w-3 text-[#667085]" aria-hidden="true" />
              <span>{activeWorkspaceId === 'ALL' ? 'Toàn nền tảng' : 'Không gian làm việc'}</span>
            </>
          )}
        </div>
      </div>

      {/* Right: Global Search + Notifications + Profile */}
      <div className="flex items-center gap-2.5">
        <div ref={searchContainerRef} className="relative hidden md:block">
          <SearchInput
            inputRef={searchInputRef}
            value={searchTerm}
            onChange={setSearchTerm}
            onFocus={() => setSearchFocused(true)}
            placeholder="Tìm dự án, nhóm, người dùng..."
            shortcutHint="Ctrl K"
            ariaLabel="Tìm kiếm toàn hệ thống"
            className="w-60 lg:w-72"
          />

          {showSearchPopover && (
            <div className="absolute right-0 z-50 mt-1.5 w-80 overflow-hidden rounded-xl border border-[#E6E9F0] bg-white shadow-xl shadow-slate-900/10">
              {!hasResults ? (
                <div className="px-4 py-6 text-center text-[13px] text-[#667085]">
                  Không tìm thấy kết quả cho &ldquo;{searchTerm}&rdquo;.
                </div>
              ) : (
                <div className="max-h-80 divide-y divide-[#E6E9F0] overflow-y-auto scrollbar-thin">
                  {searchResults.projects.length > 0 && (
                    <div className="p-1.5">
                      <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#667085]">
                        Dự án
                      </p>
                      {searchResults.projects.map((project) => (
                        <button
                          key={project.id}
                          type="button"
                          onClick={() => handleJump(projectPath(project.id))}
                          className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-[13px] text-[#182230] hover:bg-[#F7F8FC]"
                        >
                          <FolderKanban className="h-3.5 w-3.5 shrink-0 text-[#4F46E5]" />
                          <span className="truncate font-medium">{project.name}</span>
                          <span className="ml-auto font-mono text-[11px] text-[#667085]">{project.code}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  {searchResults.organizations.length > 0 && (
                    <div className="p-1.5">
                      <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#667085]">
                        Tổ chức
                      </p>
                      {searchResults.organizations.map((org) => (
                        <button
                          key={org.id}
                          type="button"
                          onClick={() => handleJump(`/organizations/${org.id}`)}
                          className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-[13px] text-[#182230] hover:bg-[#F7F8FC]"
                        >
                          <Building2 className="h-3.5 w-3.5 shrink-0 text-[#4F46E5]" />
                          <span className="truncate font-medium">{org.name}</span>
                          <span className="ml-auto font-mono text-[11px] text-[#667085]">
                            {org.slug}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}

                  {searchResults.teams.length > 0 && (
                    <div className="p-1.5">
                      <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#667085]">
                        Nhóm
                      </p>
                      {searchResults.teams.map((team) => (
                        <button
                          key={team.id}
                          type="button"
                          onClick={() => handleJump(`/teams/${team.id}`)}
                          className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-[13px] text-[#182230] hover:bg-[#F7F8FC]"
                        >
                          <UsersRound className="h-3.5 w-3.5 shrink-0 text-[#4F46E5]" />
                          <span className="truncate font-medium">{team.name}</span>
                          <span className="ml-auto truncate text-[11px] text-[#667085]">
                            {team.organizationName}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}

                  {searchResults.users.length > 0 && (
                    <div className="p-1.5">
                      <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#667085]">
                        Người dùng
                      </p>
                      {searchResults.users.map((u) => (
                        <button
                          key={u.id}
                          type="button"
                          onClick={() => handleJump(perms.canAccessPath(ROUTES.USERS) ? ROUTES.USERS : ROUTES.SETTINGS)}
                          className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-[13px] text-[#182230] hover:bg-[#F7F8FC]"
                        >
                          <UserAvatar name={u.fullName} src={u.avatarUrl} size="xs" />
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-medium">{u.fullName}</p>
                            <p className="truncate text-[11px] text-[#667085]">{u.email}</p>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        <NotificationDropdown />

        {/* Profile Dropdown */}
        <div ref={profileRef} className="relative">
          <button
            type="button"
            onClick={() => setProfileMenuOpen((prev) => !prev)}
            aria-haspopup="menu"
            aria-expanded={profileMenuOpen}
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#E6E9F0] bg-white px-2 text-left transition-colors hover:bg-[#F7F8FC]"
          >
            <UserAvatar
              name={currentUser?.fullName ?? 'Alex Mercer'}
              src={currentUser?.avatarUrl}
              size="sm"
            />
            <div className="hidden min-w-0 sm:block">
              <p className="max-w-[120px] truncate text-[12px] font-semibold leading-tight text-[#182230]">
                {currentUser?.fullName ?? 'Alex Mercer'}
              </p>
              <p className="text-[10px] font-medium leading-tight text-[#667085]">
                {getStatusLabel(currentUser?.role ?? 'ADMIN')}
              </p>
            </div>
            <ChevronDown className="hidden h-3.5 w-3.5 text-[#667085] sm:block" />
          </button>

          {profileMenuOpen && (
            <div
              role="menu"
              className="absolute right-0 z-40 mt-2 w-60 overflow-hidden rounded-xl border border-[#E6E9F0] bg-white p-1.5 shadow-xl shadow-slate-900/10"
            >
              <div className="border-b border-[#E6E9F0] px-2.5 py-2">
                <p className="truncate text-[13px] font-semibold text-[#182230]">
                  {currentUser?.fullName}
                </p>
                <p className="truncate text-[12px] text-[#667085]">{currentUser?.email}</p>
              </div>

              <div className="py-1">
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setProfileMenuOpen(false);
                    navigate(ROUTES.SETTINGS);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[13px] text-[#182230] hover:bg-[#F7F8FC]"
                >
                  <UserIcon className="h-4 w-4 text-[#667085]" />
                  <span>Tài khoản & Hồ sơ</span>
                </button>
                {perms.canAccessPath(ROUTES.ROLES) && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      navigate(ROUTES.ROLES);
                    }}
                    className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[13px] text-[#182230] hover:bg-[#F7F8FC]"
                  >
                    <ShieldCheck className="h-4 w-4 text-[#667085]" />
                    <span>Vai trò & Phân quyền</span>
                  </button>
                )}
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setProfileMenuOpen(false);
                    navigate(ROUTES.SETTINGS);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[13px] text-[#182230] hover:bg-[#F7F8FC]"
                >
                  <Settings className="h-4 w-4 text-[#667085]" />
                  <span>Cài đặt nền tảng</span>
                </button>
              </div>

              <div className="border-t border-[#E6E9F0] pt-1">
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => void handleLogout()}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[13px] text-rose-600 hover:bg-rose-50"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Đăng xuất</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
