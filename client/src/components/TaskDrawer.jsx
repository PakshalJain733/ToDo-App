import { useEffect, useState } from 'react';
import { Check, Timer, Trash2, X } from 'lucide-react';
import { toLocalDateTimeInput } from '../utils/time';
import { formatCompletedAgo } from '../utils/taskGrouping';

export function TaskDrawer({
  task,
  isOpen,
  onClose,
  onSave,
  onToggle,
  onDelete,
  onStartFocus,
  isSaving,
}) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('medium');
  const [dueDate, setDueDate] = useState('');
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');

  useEffect(() => {
    if (isOpen && task) {
      setTitle(task.title || '');
      setDescription(task.description || '');
      setPriority(task.priority || 'medium');
      setDueDate(task.dueDate ? toLocalDateTimeInput(task.dueDate) : '');
      setErrors({});
      setServerError('');
    }
  }, [isOpen, task]);

  useEffect(() => {
    if (!isOpen) return;
    const onEsc = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [isOpen, onClose]);

  if (!isOpen || !task) return null;

  const isCompleted = task.status === 'completed';

  const handleSubmit = async (e) => {
    e.preventDefault();
    const next = {};
    if (!title.trim()) next.title = 'Title is required.';
    if (description.length > 2000) next.description = 'Description is too long.';
    if (Object.keys(next).length > 0) {
      setErrors(next);
      return;
    }

    setErrors({});
    setServerError('');
    try {
      await onSave({
        title: title.trim(),
        description: description.trim(),
        priority,
        dueDate: dueDate ? new Date(dueDate).toISOString() : null,
      });
      onClose();
    } catch (err) {
      setServerError(err.message || 'Could not save changes.');
    }
  };

  return (
    <div
      className="drawer-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-title"
    >
      <div className="drawer">
        <div className="drawer-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button
              type="button"
              className={`task-check ${isCompleted ? 'checked' : ''}`}
              onClick={() => onToggle?.(task)}
              aria-label={isCompleted ? 'Reopen task' : 'Complete task'}
            >
              {isCompleted && <Check size={13} strokeWidth={3} />}
            </button>
            <h2 id="drawer-title" className="section-title" style={{ fontSize: '1.08rem' }}>
              Task details
            </h2>
          </div>

          <button type="button" className="btn-icon" onClick={onClose} aria-label="Close drawer">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="drawer-body" noValidate>
          {serverError && (
            <div className="alert alert-error" role="alert">
              {serverError}
            </div>
          )}

          {isCompleted && (
            <div className="alert alert-success" style={{ fontSize: '0.84rem' }}>
              <Check size={15} />
              {formatCompletedAgo(task.completedAt)}
            </div>
          )}

          <div className="field">
            <label htmlFor="drawer-task-title" className="field-label">
              Title
            </label>
            <input
              id="drawer-task-title"
              type="text"
              className={`input ${errors.title ? 'input-error' : ''}`}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            {errors.title && <span className="field-error">{errors.title}</span>}
          </div>

          <div className="field">
            <label htmlFor="drawer-task-desc" className="field-label">
              Notes
            </label>
            <textarea
              id="drawer-task-desc"
              className={`textarea ${errors.description ? 'input-error' : ''}`}
              rows={5}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add context, steps, or links..."
            />
            {errors.description && <span className="field-error">{errors.description}</span>}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.4fr', gap: 12 }}>
            <div className="field">
              <label htmlFor="drawer-priority" className="field-label">
                Priority
              </label>
              <select
                id="drawer-priority"
                className="select"
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>

            <div className="field">
              <label htmlFor="drawer-due" className="field-label">
                Due date &amp; time
              </label>
              <input
                id="drawer-due"
                type="datetime-local"
                className="input"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </div>
          </div>

          {!isCompleted && onStartFocus && (
            <button
              type="button"
              className="btn btn-secondary"
              style={{ alignSelf: 'flex-start' }}
              onClick={() => {
                onStartFocus(task);
                onClose();
              }}
            >
              <Timer size={15} />
              Start 25m focus timer
            </button>
          )}

          <div className="drawer-footer">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              style={{ color: 'var(--danger)' }}
              onClick={() => {
                onDelete?.(task);
                onClose();
              }}
            >
              <Trash2 size={14} />
              Delete
            </button>

            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary btn-sm" disabled={isSaving}>
                {isSaving ? 'Saving...' : 'Save changes'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
