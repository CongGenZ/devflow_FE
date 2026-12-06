import { STORAGE_KEYS } from './apiConfig';

/** Resolve a promise, returning `fallback` instead of throwing (for optional enrichment calls). */
export async function safe<T>(promise: Promise<T>, fallback: T): Promise<T> {
  try {
    return await promise;
  } catch {
    return fallback;
  }
}

/** Id of the signed-in user, from the session persisted at login / profile refresh. */
export function getCurrentUserId(): string | null {
  const raw = localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
  if (!raw) return null;
  try {
    return (JSON.parse(raw) as { id?: string }).id ?? null;
  } catch {
    return null;
  }
}

/**
 * Drop blank optional strings before a create request. Create DTOs on the backend validate
 * optional fields (phone, URL, slug) with patterns that reject "", while omitted fields pass.
 */
export function omitBlank<T extends object>(input: T): T {
  return Object.fromEntries(
    Object.entries(input).filter(([, value]) => !(typeof value === 'string' && value.trim() === '')),
  ) as T;
}
