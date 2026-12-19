import { useEffect, useRef, useState } from 'react';
import { SlidersHorizontal, X } from 'lucide-react';
import { DateRangePicker } from './DateRangePicker';

export function FiltersPopover({
  priority,
  status,
  sort,
  datePreset,
  customFrom,
  customTo,
  dateLabel,
  onPriorityChange,
  onStatusChange,
  onSortChange,
  onDatePresetChange,
  onCustomDateChange,
  onClearAll,
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onClickOutside = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const onEsc = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onClickOutside);
    window.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onClickOutside);
      window.removeEventListener('keydown', onEsc);
    };
  }, [open]);

  const activeCount = [
    priority,
    status,
    sort && sort !== 'dueDate_asc' ? sort : '',
    datePreset,
  ].filter(Boolean).length;

  const chips = [];
  if (priority) {
    chips.push({ id: 'priority', label: `Priority: ${priority}`, clear: () => onPriorityChange('') });
  }
  if (status) {
    chips.push({ id: 'status', label: `Status: ${status}`, clear: () => onStatusChange('') });
  }
  if (datePreset && dateLabel) {
    chips.push({
      id: 'date',
      label: dateLabel,
      clear: () => {
        onDatePresetChange('');
        onCustomDateChange({ from: '', to: '' });
      },
    });
  }
  if (sort && sort !== 'dueDate_asc') {
    const sortNames = {
      dueDate_desc: 'Due latest',
      priority_desc: 'High → Low',
      priority_asc: 'Low → High',
      createdAt_desc: 'Newest first',
      title_asc: 'Title A → Z',
    };
    chips.push({
      id: 'sort',
      label: `Sort: ${sortNames[sort] || sort}`,
      clear: () => onSortChange('dueDate_asc'),
    });
  }

  return (
    <div className="filters-wrap">
      <div className="filters-trigger-wrap" ref={wrapRef}>
        <button
          type="button"
          className={`btn btn-secondary btn-sm ${activeCount > 0 ? 'has-filters' : ''}`}
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-haspopup="dialog"
        >
          <SlidersHorizontal size={14} aria-hidden="true" />
          Filters
          {activeCount > 0 && <span className="filter-count-dot">{activeCount}</span>}
        </button>

        {open && (
          <div className="filters-popover" role="dialog" aria-label="Task filters">
            <div className="filters-popover-head">
              <strong>Filters &amp; sort</strong>
              {activeCount > 0 && (
                <button
                  type="button"
                  className="btn-link-subtle"
                  onClick={() => {
                    onClearAll();
                    setOpen(false);
                  }}
                >
                  Clear all
                </button>
              )}
            </div>

            <div className="filters-popover-body">
              <div className="field">
                <label htmlFor="filter-priority" className="field-label">
                  Priority
                </label>
                <select
                  id="filter-priority"
                  className="select"
                  value={priority}
                  onChange={(e) => onPriorityChange(e.target.value)}
                >
                  <option value="">All priorities</option>
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
              </div>

              <div className="field">
                <label htmlFor="filter-status" className="field-label">
                  Status
                </label>
                <select
                  id="filter-status"
                  className="select"
                  value={status}
                  onChange={(e) => onStatusChange(e.target.value)}
                >
                  <option value="">Any status</option>
                  <option value="pending">Pending</option>
                  <option value="completed">Completed</option>
                </select>
              </div>

              <div className="field">
                <label htmlFor="filter-sort" className="field-label">
                  Sort by
                </label>
                <select
                  id="filter-sort"
                  className="select"
                  value={sort}
                  onChange={(e) => onSortChange(e.target.value)}
                >
                  <option value="dueDate_asc">Due soonest</option>
                  <option value="dueDate_desc">Due latest</option>
                  <option value="priority_desc">Priority: High → Low</option>
                  <option value="priority_asc">Priority: Low → High</option>
                  <option value="createdAt_desc">Newest first</option>
                  <option value="title_asc">Title: A → Z</option>
                </select>
              </div>

              <div className="field">
                <span className="field-label">Due date</span>
                <DateRangePicker
                  preset={datePreset}
                  customFrom={customFrom}
                  customTo={customTo}
                  onSelectPreset={onDatePresetChange}
                  onCustomChange={onCustomDateChange}
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {chips.length > 0 && (
        <div className="active-filter-chips" aria-label="Active filters">
          {chips.map((chip) => (
            <span key={chip.id} className="active-chip">
              {chip.label}
              <button
                type="button"
                onClick={chip.clear}
                aria-label={`Remove filter ${chip.label}`}
              >
                <X size={12} />
              </button>
            </span>
          ))}
          <button type="button" className="btn-link-subtle" onClick={onClearAll}>
            Clear all
          </button>
        </div>
      )}
    </div>
  );
}
