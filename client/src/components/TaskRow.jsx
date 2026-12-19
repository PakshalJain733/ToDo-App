import { useEffect, useRef, useState } from 'react';
import { Check, Clock, PanelRight, Timer, Trash2 } from 'lucide-react';
import { formatRelativeDue, formatShortDateTime } from '../utils/time';
import { formatCompletedAgo } from '../utils/taskGrouping';

export function TaskRow({
  task,
  nowMs,
  selected = false,
  bulkSelected = false,
  showBulkCheckbox = false,
  onSelect,
  onBulkToggle,
  onToggle,
  onInlineSave,
  onOpenDrawer,
  onStartFocus,
  onDelete,
}) {
  const isCompleted = task.status === 'completed';
  const rel = task.dueDate ? formatRelativeDue(task.dueDate, task.status, nowMs) : null;
  const isOverdue = !isCompleted && Boolean(rel?.isOverdue);

  const [editingTitle, setEditingTitle] = useState(false);
  const [draftTitle, setDraftTitle] = useState(task.title);
  const inputRef = useRef(null);

  useEffect(() => {
    setDraftTitle(task.title);
  }, [task.title]);

  useEffect(() => {
    if (editingTitle && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editingTitle]);

  const commitInlineTitle = () => {
    const trimmed = draftTitle.trim();
    setEditingTitle(false);
    if (!trimmed || trimmed === task.title) {
      setDraftTitle(task.title);
      return;
    }
    onInlineSave?.(task, { title: trimmed });
  };

  return (
    <article
      className={`task-row prio-${task.priority} ${isCompleted ? 'completed' : ''} ${
        isOverdue ? 'overdue' : ''
      } ${selected ? 'selected' : ''} ${bulkSelected ? 'bulk-selected' : ''}`}
      onClick={() => onSelect?.(task.id)}
      aria-label={`Task: ${task.title}`}
    >
      {onBulkToggle && (
        <label
          className={`task-bulk-check ${showBulkCheckbox || bulkSelected ? 'visible' : ''}`}
          onClick={(e) => e.stopPropagation()}
          title="Select task"
        >
          <input
            type="checkbox"
            checked={bulkSelected}
            onChange={() => onBulkToggle(task.id)}
            aria-label={`Select "${task.title}"`}
          />
        </label>
      )}

      <button
        type="button"
        className={`task-check ${isCompleted ? 'checked' : ''}`}
        onClick={(e) => {
          e.stopPropagation();
          onToggle?.(task);
        }}
        aria-label={isCompleted ? `Reopen "${task.title}"` : `Complete "${task.title}"`}
        aria-pressed={isCompleted}
      >
        {isCompleted && <Check size={13} strokeWidth={3} />}
      </button>

      <div className="task-row-main">
        <div className="task-row-top">
          {editingTitle ? (
            <input
              ref={inputRef}
              type="text"
              className="task-inline-input"
              value={draftTitle}
              onClick={(e) => e.stopPropagation()}
              onChange={(e) => setDraftTitle(e.target.value)}
              onBlur={commitInlineTitle}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  commitInlineTitle();
                } else if (e.key === 'Escape') {
                  setDraftTitle(task.title);
                  setEditingTitle(false);
                }
              }}
              aria-label="Edit task title"
            />
          ) : (
            <button
              type="button"
              className="task-row-title"
              onClick={(e) => {
                e.stopPropagation();
                if (!isCompleted) setEditingTitle(true);
                else onOpenDrawer?.(task);
              }}
              title={isCompleted ? 'View details' : 'Click to rename inline'}
            >
              <span className={`prio-dot dot-${task.priority}`} aria-hidden="true" />
              <span>{task.title}</span>
            </button>
          )}
        </div>

        {task.description && <p className="task-row-desc">{task.description}</p>}
      </div>

      <div className="task-row-right">
        {isCompleted ? (
          <span className="task-row-meta completed-meta">
            {formatCompletedAgo(task.completedAt, nowMs)}
          </span>
        ) : rel ? (
          <span
            className={`task-row-meta ${isOverdue ? 'is-overdue' : ''}`}
            title={formatShortDateTime(task.dueDate)}
          >
            <Clock size={12} aria-hidden="true" />
            {rel.label}
          </span>
        ) : null}

        <div className="task-row-actions">
          {!isCompleted && onStartFocus && (
            <button
              type="button"
              className="btn-icon"
              onClick={(e) => {
                e.stopPropagation();
                onStartFocus(task);
              }}
              aria-label={`Start 25-minute focus timer for "${task.title}"`}
              title="Start focus timer (25m)"
            >
              <Timer size={15} />
            </button>
          )}
          <button
            type="button"
            className="btn-icon"
            onClick={(e) => {
              e.stopPropagation();
              onOpenDrawer?.(task);
            }}
            aria-label={`Open details for "${task.title}"`}
            title="Details (e)"
          >
            <PanelRight size={15} />
          </button>
          <button
            type="button"
            className="btn-icon danger"
            onClick={(e) => {
              e.stopPropagation();
              onDelete?.(task);
            }}
            aria-label={`Delete "${task.title}"`}
            title="Delete"
          >
            <Trash2 size={15} />
          </button>
        </div>
      </div>
    </article>
  );
}
