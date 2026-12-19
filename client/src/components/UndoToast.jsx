import { X } from 'lucide-react';
import { useUndoToast } from '../context/UndoToastContext';

export function UndoToastContainer() {
  const { toasts, handleUndo, dismissToast } = useUndoToast();

  if (toasts.length === 0) return null;

  return (
    <div className="toast-container" aria-live="polite" aria-atomic="false">
      {toasts.map((toast) => (
        <div key={toast.id} className="toast" role="status">
          <span style={{ fontSize: '0.9rem', fontWeight: 500, flex: 1 }}>{toast.message}</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            {toast.undoLabel && (
              <button
                type="button"
                className="toast-undo"
                onClick={() => handleUndo(toast.id)}
              >
                {toast.undoLabel}
              </button>
            )}
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              style={{
                color: 'inherit',
                opacity: 0.7,
                padding: 4,
                display: 'inline-flex',
              }}
            >
              <X size={15} />
            </button>
          </div>
          <div
            className="toast-progress"
            style={{ animationDuration: `${toast.duration}ms` }}
          />
        </div>
      ))}
    </div>
  );
}
