import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';

const UndoToastContext = createContext(null);
const DEFAULT_DURATION_MS = 5000;

export function UndoToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timersRef = useRef(new Map());
  const callbacksRef = useRef(new Map());

  // Flush pending commit callbacks on unmount so deferred deletes aren't silently dropped
  useEffect(() => {
    const timers = timersRef.current;
    const callbacks = callbacksRef.current;
    return () => {
      for (const timer of timers.values()) {
        clearTimeout(timer);
      }
      for (const { onCommit } of callbacks.values()) {
        if (onCommit) onCommit();
      }
      timers.clear();
      callbacks.clear();
    };
  }, []);

  const showToast = useCallback(
    ({ message, undoLabel = 'Undo', onUndo, onCommit, duration = DEFAULT_DURATION_MS }) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

      callbacksRef.current.set(id, { onUndo, onCommit });

      const timer = setTimeout(() => {
        const entry = callbacksRef.current.get(id);
        callbacksRef.current.delete(id);
        timersRef.current.delete(id);
        setToasts((prev) => prev.filter((t) => t.id !== id));
        if (entry?.onCommit) {
          entry.onCommit();
        }
      }, duration);

      timersRef.current.set(id, timer);
      setToasts((prev) => [...prev.slice(-2), { id, message, undoLabel, duration }]);

      return id;
    },
    []
  );

  const handleUndo = useCallback((id) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
    const entry = callbacksRef.current.get(id);
    callbacksRef.current.delete(id);
    setToasts((prev) => prev.filter((t) => t.id !== id));
    if (entry?.onUndo) {
      entry.onUndo();
    }
  }, []);

  const dismissToast = useCallback((id) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
    const entry = callbacksRef.current.get(id);
    callbacksRef.current.delete(id);
    setToasts((prev) => prev.filter((t) => t.id !== id));
    if (entry?.onCommit) {
      entry.onCommit();
    }
  }, []);

  return (
    <UndoToastContext.Provider value={{ toasts, showToast, handleUndo, dismissToast }}>
      {children}
    </UndoToastContext.Provider>
  );
}

export function useUndoToast() {
  const ctx = useContext(UndoToastContext);
  if (!ctx) throw new Error('useUndoToast must be used within UndoToastProvider');
  return ctx;
}
