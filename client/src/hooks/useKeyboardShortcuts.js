import { useEffect } from 'react';

function isEditableElement(target) {
  if (!target || !(target instanceof HTMLElement)) return false;
  const tag = target.tagName.toLowerCase();
  if (tag === 'input' || tag === 'textarea' || tag === 'select') return true;
  return target.isContentEditable;
}

/**
 * Global keyboard shortcuts:
 *  - Ctrl/Cmd+K: open command palette
 *  - n: new task
 *  - /: focus search
 *  - e: edit selected task
 *  - space: toggle selected task complete/reopen
 */
export function useKeyboardShortcuts(handlers) {
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        handlers.onCommandPalette?.();
        return;
      }

      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (isEditableElement(e.target)) return;

      const key = e.key.toLowerCase();
      if (key === 'n') {
        e.preventDefault();
        handlers.onNewTask?.();
      } else if (key === '/') {
        e.preventDefault();
        handlers.onSearch?.();
      } else if (key === 'e') {
        if (handlers.onEditSelected?.()) {
          e.preventDefault();
        }
      } else if (e.key === ' ') {
        if (handlers.onToggleSelected?.()) {
          e.preventDefault();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handlers]);
}
