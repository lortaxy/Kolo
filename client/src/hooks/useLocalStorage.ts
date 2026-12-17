import { useCallback, useState } from 'react';

/** useState that persists to localStorage. Falls back silently if storage is unavailable. */
export function useLocalStorage<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return initial;
      const parsed = JSON.parse(raw) as T;
      // Merge plain objects so newly added settings get defaults for returning users.
      return Array.isArray(parsed) || typeof parsed !== 'object' ? parsed : { ...initial, ...parsed };
    } catch {
      return initial;
    }
  });

  const update = useCallback(
    (next: T | ((previous: T) => T)) => {
      setValue((previous) => {
        const resolved = typeof next === 'function' ? (next as (p: T) => T)(previous) : next;
        try {
          localStorage.setItem(key, JSON.stringify(resolved));
        } catch {
          /* storage full or blocked – keep in-memory state */
        }
        return resolved;
      });
    },
    [key],
  );

  return [value, update] as const;
}
