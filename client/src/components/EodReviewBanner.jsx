import { ArrowRight, Sunset } from 'lucide-react';

export function EodReviewBanner({ unfinishedTasks, onMoveToTomorrow, onMoveAll }) {
  const hour = new Date().getHours();
  if (hour < 18 || !unfinishedTasks || unfinishedTasks.length === 0) return null;

  return (
    <section className="eod-banner" aria-label="End-of-day review">
      <div className="eod-banner-head">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span className="eod-icon" aria-hidden="true">
            <Sunset size={16} />
          </span>
          <div>
            <strong>End-of-day review</strong>
            <p className="muted" style={{ fontSize: '0.82rem' }}>
              {unfinishedTasks.length} unfinished {unfinishedTasks.length === 1 ? 'task' : 'tasks'}{' '}
              left today. Move them to tomorrow to keep tonight calm.
            </p>
          </div>
        </div>
        {unfinishedTasks.length > 1 && (
          <button type="button" className="btn btn-secondary btn-sm" onClick={onMoveAll}>
            Move all
            <ArrowRight size={13} />
          </button>
        )}
      </div>

      <div className="eod-list">
        {unfinishedTasks.slice(0, 3).map((task) => (
          <div key={task.id} className="eod-row">
            <span className="eod-task-title">{task.title}</span>
            <button
              type="button"
              className="btn-link-subtle"
              onClick={() => onMoveToTomorrow(task)}
            >
              Move to tomorrow
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}
