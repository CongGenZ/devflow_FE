import { App as AntdApp, ConfigProvider } from 'antd';
import viVN from 'antd/locale/vi_VN';
import { AppProvider } from '@/hooks/useAppContext';
import { AppRouter } from '@/routes/AppRouter';

export function App() {
  return (
    <ConfigProvider
      locale={viVN}
      theme={{
        token: {
          colorPrimary: '#4F46E5',
          colorInfo: '#4F46E5',
          colorText: '#182230',
          colorTextSecondary: '#667085',
          colorBorder: '#E6E9F0',
          colorBgContainer: '#FFFFFF',
          colorBgLayout: '#F7F8FC',
          borderRadius: 8,
          fontFamily:
            "Inter, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
        },
      }}
    >
      <AntdApp>
        <AppProvider>
          <AppRouter />
        </AppProvider>
      </AntdApp>
    </ConfigProvider>
  );
}

export default App;

