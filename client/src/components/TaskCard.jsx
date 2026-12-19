import { AlertCircle, Check, Clock, Pencil, Trash2 } from 'lucide-react';
import { formatRelativeDue, formatShortDateTime } from '../utils/time';

export function TaskCard({
  task,
  nowMs,
  selected = false,
  onSelect,
  onToggle,
  onEdit,
  onDelete,
}) {
  const isCompleted = task.status === 'completed';
  const rel = task.dueDate ? formatRelativeDue(task.dueDate, task.status, nowMs) : null;
  // Rule: completed tasks are never overdue
  const isOverdue = !isCompleted && Boolean(rel?.isOverdue);

  return (
    <article
      className={`task-card ${isCompleted ? 'completed' : ''} ${isOverdue ? 'overdue' : ''} ${
        selected ? 'selected' : ''
      }`}
      onClick={() => onSelect?.(task.id)}
      tabIndex={0}
      aria-label={`Task: ${task.title}`}
      onKeyDown={(e) => {
        if (e.target === e.currentTarget && e.key === 'Enter') {
          onEdit?.(task);
        }
      }}
    >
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
        {isCompleted && <Check size={14} strokeWidth={3} />}
      </button>

      <div className="task-body">
        <div className="task-title">{task.title}</div>
        {task.description && <p className="task-desc">{task.description}</p>}
        <div className="task-meta">
          <span className={`chip chip-${task.priority}`}>{task.priority}</span>

          {rel && (
            <span
              className={`chip ${isOverdue ? 'chip-overdue' : 'chip-time'}`}
              title={formatShortDateTime(task.dueDate)}
            >
              {isOverdue ? <AlertCircle size={12} /> : <Clock size={12} />}
              {rel.label}
            </span>
          )}
        </div>
      </div>

      <div className="task-actions">
        <button
          type="button"
          className="btn-icon"
          onClick={(e) => {
            e.stopPropagation();
            onEdit?.(task);
          }}
          aria-label={`Edit "${task.title}"`}
          title="Edit (e)"
        >
          <Pencil size={15} />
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
    </article>
  );
}
