/**
 * Notifies views that project data changed. Services emit after every successful mutation;
 * a real API client should keep doing the same (or replace this with a query cache).
 */
let version = 0;
const listeners = new Set<() => void>();

export const changeBus = {
  emit(): void {
    version += 1;
    listeners.forEach((listener) => listener());
  },
  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  getVersion(): number {
    return version;
  },
};
