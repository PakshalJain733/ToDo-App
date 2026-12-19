import { useMemo, useState } from 'react';
import { Calendar, Flag, Plus, Sparkles } from 'lucide-react';
import { parseQuickAdd } from '../utils/nlParser';
import { formatShortDateTime } from '../utils/time';
import { useCreateTask } from '../hooks/useTasks';

export function QuickAddBar({ inputRef, placeholder = 'Try: "Submit report tomorrow 5pm !high"' }) {
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const createTask = useCreateTask();

  const parsed = useMemo(() => parseQuickAdd(value), [value]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = value.trim();
    if (!trimmed) {
      setError('Type a task title first.');
      return;
    }
    setError('');
    try {
      await createTask.mutateAsync({
        title: parsed.title,
        priority: parsed.priority || 'medium',
        dueDate: parsed.dueDate ? parsed.dueDate.toISOString() : null,
      });
      setValue('');
    } catch (err) {
      setError(err.message || 'Could not create task.');
    }
  };

  return (
    <form className="quick-add" onSubmit={handleSubmit} aria-label="Quick add task">
      <div className="quick-add-row">
        <Sparkles size={17} style={{ color: 'var(--accent)', flexShrink: 0 }} aria-hidden="true" />
        <input
          ref={inputRef}
          type="text"
          className="quick-add-input"
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            if (error) setError('');
          }}
          placeholder={placeholder}
          aria-label="Quick add task with natural language"
        />
        <button
          type="submit"
          className="btn btn-primary btn-sm"
          disabled={createTask.isPending || !value.trim()}
        >
          <Plus size={15} />
          Add
        </button>
      </div>

      {value.trim() && (
        <div className="quick-add-preview" aria-live="polite">
          <span className="muted" style={{ fontWeight: 600 }}>
            Preview:
          </span>
          <span style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{parsed.title}</span>
          {parsed.dueDate && (
            <span className="chip chip-time">
              <Calendar size={12} />
              {formatShortDateTime(parsed.dueDate.toISOString())}
            </span>
          )}
          {parsed.priority && (
            <span className={`chip chip-${parsed.priority}`}>
              <Flag size={11} />
              {parsed.priority}
            </span>
          )}
          {!parsed.hasParsedTokens && (
            <span className="muted">Tip: add &ldquo;tomorrow 5pm !high&rdquo;</span>
          )}
        </div>
      )}

      {error && (
        <div className="field-error" style={{ marginTop: 6 }} role="alert">
          {error}
        </div>
      )}
    </form>
  );
}
