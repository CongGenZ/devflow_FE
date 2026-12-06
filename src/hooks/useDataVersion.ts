import { useSyncExternalStore } from 'react';
import { changeBus } from '@/services/changeBus';

/** Increases whenever project data changes; add it to fetch dependencies to stay current. */
export function useDataVersion(): number {
  return useSyncExternalStore(changeBus.subscribe, changeBus.getVersion);
}
