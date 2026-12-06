import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { LoginRequest } from '@/types/auth';
import type { NotificationItem } from '@/types/common';
import type { Organization } from '@/types/organization';
import type { User } from '@/types/user';
import { STORAGE_KEYS } from '@/services/apiConfig';
import { authService } from '@/services/authService';
import { dashboardService } from '@/services/dashboardService';
import { directoryService } from '@/services/directoryService';
import { organizationService } from '@/services/organizationService';

interface AppContextValue {
  currentUser: User | null;
  isAuthenticated: boolean;
  authLoading: boolean;
  login: (payload: LoginRequest) => Promise<void>;
  logout: () => Promise<void>;
  refreshCurrentUser: () => Promise<void>;
  activeWorkspaceId: string | 'ALL';
  setActiveWorkspaceId: (id: string | 'ALL') => void;
  activeWorkspace: Organization | null;
  workspaceOptions: Organization[];
  notifications: NotificationItem[];
  unreadNotificationCount: number;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  refreshWorkspaceData: () => Promise<void>;
  dataVersion: number;
  bumpDataVersion: () => void;
  sidebarCollapsed: boolean;
  toggleSidebarCollapsed: () => void;
  mobileDrawerOpen: boolean;
  setMobileDrawerOpen: (open: boolean) => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export function AppProvider({ children }: { children: ReactNode }) {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [workspaceOptions, setWorkspaceOptions] = useState<Organization[]>([]);
  const [activeWorkspaceId, setActiveWorkspaceIdState] = useState<string | 'ALL'>(() => {
    return localStorage.getItem(STORAGE_KEYS.WORKSPACE_ID) ?? 'ALL';
  });
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [dataVersion, setDataVersion] = useState(0);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    return localStorage.getItem(STORAGE_KEYS.SIDEBAR_COLLAPSED) === 'true';
  });
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const refreshWorkspaceData = useCallback(async () => {
    try {
      const [orgPage, notifList] = await Promise.all([
        organizationService.listOrganizations({ page: 0, size: 50 }),
        dashboardService.listNotifications(),
      ]);
      setWorkspaceOptions(orgPage.content);
      setNotifications(notifList);
    } catch {
      // Keep existing state if background refresh fails
    }
  }, []);

  const refreshCurrentUser = useCallback(async () => {
    setAuthLoading(true);
    try {
      const user = await authService.getCurrentUser();
      setCurrentUser(user);
      await refreshWorkspaceData();
    } catch {
      setCurrentUser(null);
    } finally {
      setAuthLoading(false);
    }
  }, [refreshWorkspaceData]);

  useEffect(() => {
    void refreshCurrentUser();
  }, [refreshCurrentUser]);

  const bumpDataVersion = useCallback(() => {
    setDataVersion((v) => v + 1);
    void refreshWorkspaceData();
  }, [refreshWorkspaceData]);

  const login = useCallback(
    async (payload: LoginRequest) => {
      const auth = await authService.login(payload);
      setCurrentUser(auth.user);
      await refreshWorkspaceData();
    },
    [refreshWorkspaceData],
  );

  const logout = useCallback(async () => {
    await authService.logout();
    directoryService.reset();
    setCurrentUser(null);
  }, []);

  const setActiveWorkspaceId = useCallback((id: string | 'ALL') => {
    setActiveWorkspaceIdState(id);
    localStorage.setItem(STORAGE_KEYS.WORKSPACE_ID, id);
  }, []);

  const toggleSidebarCollapsed = useCallback(() => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem(STORAGE_KEYS.SIDEBAR_COLLAPSED, String(next));
      return next;
    });
  }, []);

  const markNotificationRead = useCallback(async (id: string) => {
    const updated = await dashboardService.markNotificationRead(id);
    setNotifications(updated);
  }, []);

  const markAllNotificationsRead = useCallback(async () => {
    const updated = await dashboardService.markAllNotificationsRead();
    setNotifications(updated);
  }, []);

  const activeWorkspace = useMemo(() => {
    if (activeWorkspaceId === 'ALL') return null;
    return workspaceOptions.find((org) => org.id === activeWorkspaceId) ?? null;
  }, [activeWorkspaceId, workspaceOptions]);

  const unreadNotificationCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications],
  );

  const value = useMemo<AppContextValue>(
    () => ({
      currentUser,
      isAuthenticated: Boolean(currentUser),
      authLoading,
      login,
      logout,
      refreshCurrentUser,
      activeWorkspaceId,
      setActiveWorkspaceId,
      activeWorkspace,
      workspaceOptions,
      notifications,
      unreadNotificationCount,
      markNotificationRead,
      markAllNotificationsRead,
      refreshWorkspaceData,
      dataVersion,
      bumpDataVersion,
      sidebarCollapsed,
      toggleSidebarCollapsed,
      mobileDrawerOpen,
      setMobileDrawerOpen,
    }),
    [
      currentUser,
      authLoading,
      login,
      logout,
      refreshCurrentUser,
      activeWorkspaceId,
      setActiveWorkspaceId,
      activeWorkspace,
      workspaceOptions,
      notifications,
      unreadNotificationCount,
      markNotificationRead,
      markAllNotificationsRead,
      refreshWorkspaceData,
      dataVersion,
      bumpDataVersion,
      sidebarCollapsed,
      toggleSidebarCollapsed,
      mobileDrawerOpen,
      setMobileDrawerOpen,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useAppContext(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useAppContext must be used within AppProvider');
  }
  return ctx;
}

