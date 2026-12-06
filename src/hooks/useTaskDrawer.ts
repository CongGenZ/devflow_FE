import { useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';

const PARAM = 'task';

/** The open task lives in the URL (?task=id), so any page can open it and the link can be shared. */
export function useTaskDrawer() {
  const [params, setParams] = useSearchParams();

  const openTask = useCallback(
    (id: string) =>
      setParams((current) => {
        const next = new URLSearchParams(current);
        next.set(PARAM, id);
        return next;
      }),
    [setParams],
  );

  const closeTask = useCallback(
    () =>
      setParams(
        (current) => {
          const next = new URLSearchParams(current);
          next.delete(PARAM);
          return next;
        },
        { replace: true },
      ),
    [setParams],
  );

  return { taskId: params.get(PARAM), openTask, closeTask };
}
