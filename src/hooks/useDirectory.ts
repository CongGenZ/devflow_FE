import { useEffect, useState } from 'react';
import { directoryService, type Directory } from '@/services/directoryService';

const EMPTY: Directory = { people: [], teams: [] };

export function useDirectory(enabled: boolean): { directory: Directory; loading: boolean } {
  const [directory, setDirectory] = useState<Directory>(EMPTY);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    setLoading(true);
    directoryService
      .getDirectory()
      .then((result) => active && setDirectory(result))
      .catch(() => active && setDirectory(EMPTY))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [enabled]);

  return { directory, loading };
}
