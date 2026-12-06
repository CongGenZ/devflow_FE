import { App } from 'antd';
import { useMemo } from 'react';

export interface ToastApi {
  success: (title: string, description?: string) => void;
  error: (title: string, description?: string) => void;
  info: (title: string, description?: string) => void;
  warning: (title: string, description?: string) => void;
}

export function useToast(): ToastApi {
  const { notification } = App.useApp();

  return useMemo(
    () => ({
      success: (title: string, description?: string) => {
        notification.success({
          message: title,
          description,
          placement: 'bottomRight',
          duration: 3.5,
        });
      },
      error: (title: string, description?: string) => {
        notification.error({
          message: title,
          description,
          placement: 'bottomRight',
          duration: 4.5,
        });
      },
      info: (title: string, description?: string) => {
        notification.info({
          message: title,
          description,
          placement: 'bottomRight',
          duration: 3.5,
        });
      },
      warning: (title: string, description?: string) => {
        notification.warning({
          message: title,
          description,
          placement: 'bottomRight',
          duration: 4,
        });
      },
    }),
    [notification],
  );
}

