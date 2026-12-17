import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useLocalStorage } from '../hooks/useLocalStorage';
import type { AppNotification, HistoryItem, Place, Profile, SavedPlaces, Settings } from '../types';

export interface Toast {
  id: string;
  title: string;
  body: string;
  kind: AppNotification['kind'];
}

const DEFAULT_SETTINGS: Settings = { theme: 'system', liveTracking: true };
const DEFAULT_PROFILE: Profile = { name: 'Guest rider', email: '' };
const MAX_RECENTS = 6;
const MAX_NOTIFICATIONS = 30;

function useStoreState() {
  const [settings, setSettings] = useLocalStorage<Settings>('kolo:settings', DEFAULT_SETTINGS);
  const [profile, setProfile] = useLocalStorage<Profile>('kolo:profile', DEFAULT_PROFILE);
  const [saved, setSaved] = useLocalStorage<SavedPlaces>('kolo:saved', {});
  const [recents, setRecents] = useLocalStorage<Place[]>('kolo:recents', []);
  const [history, setHistory] = useLocalStorage<HistoryItem[]>('kolo:history', []);
  const [notifications, setNotifications] = useLocalStorage<AppNotification[]>('kolo:notifications', []);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [systemDark, setSystemDark] = useState(() => matchMedia('(prefers-color-scheme: dark)').matches);

  useEffect(() => {
    const query = matchMedia('(prefers-color-scheme: dark)');
    const listener = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    query.addEventListener('change', listener);
    return () => query.removeEventListener('change', listener);
  }, []);

  const resolvedTheme: 'light' | 'dark' = settings.theme === 'system' ? (systemDark ? 'dark' : 'light') : settings.theme;
  useEffect(() => {
    document.documentElement.dataset.theme = resolvedTheme;
  }, [resolvedTheme]);

  const dismissToast = useCallback((id: string) => setToasts((t) => t.filter((x) => x.id !== id)), []);

  const notify = useCallback(
    (title: string, body: string, kind: AppNotification['kind'] = 'info') => {
      const id = crypto.randomUUID();
      setNotifications((n) => [{ id, title, body, kind, at: Date.now(), read: false }, ...n].slice(0, MAX_NOTIFICATIONS));
      setToasts((t) => [...t.slice(-2), { id, title, body, kind }]);
      setTimeout(() => dismissToast(id), 4500);
    },
    [setNotifications, dismissToast],
  );

  const addRecent = useCallback(
    (place: Place) => setRecents((r) => [place, ...r.filter((p) => p.id !== place.id)].slice(0, MAX_RECENTS)),
    [setRecents],
  );
  const addHistory = useCallback((item: HistoryItem) => setHistory((h) => [item, ...h]), [setHistory]);
  const markAllRead = useCallback(() => setNotifications((n) => n.map((x) => ({ ...x, read: true }))), [setNotifications]);

  const resetAll = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
    setProfile(DEFAULT_PROFILE);
    setSaved({});
    setRecents([]);
    setHistory([]);
    setNotifications([]);
  }, [setSettings, setProfile, setSaved, setRecents, setHistory, setNotifications]);

  return {
    settings, setSettings, resolvedTheme, profile, setProfile, saved, setSaved,
    recents, addRecent, clearRecents: () => setRecents([]),
    history, addHistory, notifications, notify, markAllRead, clearNotifications: () => setNotifications([]),
    toasts, dismissToast, resetAll,
  };
}

export type Store = ReturnType<typeof useStoreState>;
const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const value = useStoreState();
  return <StoreContext.Provider value={useMemo(() => value, [value])}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const store = useContext(StoreContext);
  if (!store) throw new Error('useStore must be used inside <StoreProvider>');
  return store;
}
