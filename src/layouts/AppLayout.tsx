import { Outlet } from 'react-router-dom';
import { Header } from '@/components/layout/Header';
import { Sidebar } from '@/components/layout/Sidebar';
import { TaskDrawerHost } from '@/components/task/TaskDrawer';

export function AppLayout() {
  return (
    <div className="flex min-h-screen bg-[#F7F8FC] text-[#182230]">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header />
        <main className="flex-1">
          <div className="mx-auto w-full max-w-[1440px] px-4 py-5 sm:px-6 sm:py-6">
            <Outlet />
          </div>
        </main>
      </div>
      <TaskDrawerHost />
    </div>
  );
}

