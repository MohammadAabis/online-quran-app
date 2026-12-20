import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../lib/api';

const NotificationContext = createContext(null);
const POLL_MS = 45_000;

/**
 * Keeps the signed-in user's latest notifications and unread count fresh: loads on mount,
 * polls every 45 s while the tab is visible, and refreshes as soon as the tab regains focus.
 */
export function NotificationProvider({ children }) {
  const [state, setState] = useState({ items: [], unread: 0, classNotice: null, loaded: false, error: null });
  const inFlight = useRef(null);

  const reload = useCallback(async () => {
    inFlight.current?.abort();
    const ctrl = new AbortController();
    inFlight.current = ctrl;
    try {
      const d = await api.get('/notifications?limit=8', { signal: ctrl.signal });
      setState({ items: d.items, unread: d.unread, classNotice: d.classNotice, loaded: true, error: null });
    } catch (error) {
      if (error.name !== 'AbortError') setState((s) => ({ ...s, loaded: true, error }));
    }
  }, []);

  useEffect(() => {
    reload();
    const tick = () => document.visibilityState === 'visible' && reload();
    const t = setInterval(tick, POLL_MS);
    document.addEventListener('visibilitychange', tick);
    window.addEventListener('focus', tick);
    return () => {
      clearInterval(t);
      document.removeEventListener('visibilitychange', tick);
      window.removeEventListener('focus', tick);
      inFlight.current?.abort();
    };
  }, [reload]);

  const markRead = useCallback(async (n) => {
    if (n.read) return;
    setState((s) => ({
      ...s,
      unread: Math.max(0, s.unread - 1),
      items: s.items.map((x) => (x.id === n.id ? { ...x, read: true } : x)),
    }));
    await api.post(`/notifications/${n.id}/read`).catch(() => {});
  }, []);

  const markAllRead = useCallback(async () => {
    setState((s) => ({ ...s, unread: 0, items: s.items.map((x) => ({ ...x, read: true })) }));
    await api.post('/notifications/read-all').catch(() => {});
    reload();
  }, [reload]);

  const value = useMemo(() => ({ ...state, reload, markRead, markAllRead }), [state, reload, markRead, markAllRead]);
  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useNotifications() {
  const ctx = useContext(NotificationContext);
  if (!ctx) throw new Error('useNotifications must be used inside NotificationProvider');
  return ctx;
}
