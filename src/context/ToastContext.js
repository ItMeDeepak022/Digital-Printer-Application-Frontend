'use client';

import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { AlertCircle, CheckCircle2, Info, Loader2, X } from 'lucide-react';

const ToastContext = createContext({
  toast: {
    success: () => {},
    error: () => {},
    info: () => {},
    loading: () => '',
    update: () => {},
    dismiss: () => {},
  },
});

const ICON_STYLES = {
  success: { icon: CheckCircle2, colorClass: 'text-forest' },
  error: { icon: AlertCircle, colorClass: 'text-red-600' },
  info: { icon: Info, colorClass: 'text-copper-dark' },
  loading: { icon: Loader2, colorClass: 'text-forest' },
};

export function ToastProvider({ children }) {
  const pathname = usePathname();
  const [items, setItems] = useState([]);
  const timersRef = useRef(new Map());
  const counterRef = useRef(0);

  const dismiss = useCallback((id) => {
    const existingTimer = timersRef.current.get(id);
    if (existingTimer) {
      clearTimeout(existingTimer);
      timersRef.current.delete(id);
    }
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const scheduleDismiss = useCallback(
    (id, durationMs) => {
      const existingTimer = timersRef.current.get(id);
      if (existingTimer) {
        clearTimeout(existingTimer);
        timersRef.current.delete(id);
      }
      if (durationMs && durationMs > 0) {
        const t = setTimeout(() => dismiss(id), durationMs);
        timersRef.current.set(id, t);
      }
    },
    [dismiss]
  );

  const push = useCallback(
    (type, message, _title, durationMs) => {
      counterRef.current += 1;
      const id = `dh-toast-${Date.now()}-${counterRef.current}`;
      const defaultDuration = type === 'loading' ? 0 : type === 'error' ? 4500 : 3200;
      const ttl = durationMs !== undefined ? durationMs : defaultDuration;

      setItems((prev) => [...prev, { id, type, message }].slice(-4));

      if (ttl > 0) {
        scheduleDismiss(id, ttl);
      }
      return id;
    },
    [scheduleDismiss]
  );

  const update = useCallback(
    (id, { type = 'success', message, durationMs } = {}) => {
      const ttl = durationMs !== undefined ? durationMs : type === 'error' ? 4500 : 3200;
      setItems((prev) =>
        prev.map((item) =>
          item.id === id
            ? { ...item, type, message: message ?? item.message }
            : item
        )
      );
      scheduleDismiss(id, ttl);
    },
    [scheduleDismiss]
  );

  const toast = useMemo(
    () => ({
      success: (message, title, durationMs) => push('success', message, title, durationMs),
      error: (message, title, durationMs) => push('error', message, title, durationMs),
      info: (message, title, durationMs) => push('info', message, title, durationMs),
      loading: (message, title) => push('loading', message, title, 0),
      update,
      dismiss,
    }),
    [push, update, dismiss]
  );

  const isAuthPage = pathname === '/auth' || pathname?.startsWith('/auth/');

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}

      {/* Clean, Minimal Top-Right Toast Stack */}
      <div
        role="region"
        aria-live="polite"
        aria-label="Notifications"
        className={`fixed right-4 sm:right-6 z-50 w-[calc(100%-2rem)] max-w-sm space-y-2 pointer-events-none ${
          isAuthPage ? 'top-5' : 'top-20'
        }`}
      >
        {items.map((item) => {
          const meta = ICON_STYLES[item.type] || ICON_STYLES.info;
          const Icon = meta.icon;
          const isLoading = item.type === 'loading';
          const borderTone =
            item.type === 'error'
              ? 'border-red-200'
              : item.type === 'success'
              ? 'border-forest/30'
              : 'border-stone-300';

          return (
            <div
              key={item.id}
              className={`pointer-events-auto flex items-center gap-2.5 rounded-xl bg-white border ${borderTone} shadow-lg px-3.5 py-2.5 text-xs text-ink animate-toastIn`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${meta.colorClass} ${isLoading ? 'animate-spin' : ''}`} />
              <span className="flex-1 font-medium leading-snug">{item.message}</span>
              <button
                type="button"
                onClick={() => dismiss(item.id)}
                className="p-0.5 rounded-full text-ink-muted hover:text-ink hover:bg-stone-100 transition-colors shrink-0"
                aria-label="Close"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext).toast;
}
