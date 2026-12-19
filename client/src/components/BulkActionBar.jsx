import { Check, Trash2, X } from 'lucide-react';

export function BulkActionBar({ count, onCompleteSelected, onDeleteSelected, onClear }) {
  if (count === 0) return null;

  return (
    <div className="bulk-bar" role="region" aria-label="Bulk task actions">
      <span className="bulk-bar-count">
        {count} selected
      </span>

      <div className="bulk-bar-actions">
        <button
          type="button"
          className="btn btn-sm bulk-btn-complete"
          onClick={onCompleteSelected}
        >
          <Check size={14} />
          Complete
        </button>
        <button
          type="button"
          className="btn btn-sm bulk-btn-delete"
          onClick={onDeleteSelected}
        >
          <Trash2 size={14} />
          Delete
        </button>
        <button
          type="button"
          className="btn-icon"
          style={{ color: 'inherit', opacity: 0.75 }}
          onClick={onClear}
          aria-label="Clear selection"
        >
          <X size={16} />
        </button>
      </div>
    </div>
  );
}
