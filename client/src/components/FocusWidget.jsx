import { Check, Pause, Play, RotateCcw, X } from 'lucide-react';
import { useFocus } from '../context/FocusContext';

function formatClock(totalSeconds) {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function FocusWidget() {
  const {
    activeTask,
    totalSeconds,
    remainingSeconds,
    isRunning,
    justFinished,
    togglePause,
    resetTimer,
    finishEarly,
    closeWidget,
  } = useFocus();

  if (!activeTask) return null;

  const progress = totalSeconds > 0 ? 1 - remainingSeconds / totalSeconds : 0;

  return (
    <aside className="focus-widget" aria-label="Focus mode timer">
      <div className="focus-widget-top">
        <div style={{ minWidth: 0, flex: 1 }}>
          <div className="focus-widget-kicker">
            {justFinished ? 'Session logged' : isRunning ? 'Focusing' : 'Paused'}
          </div>
          <div className="focus-widget-title" title={activeTask.title}>
            {activeTask.title}
          </div>
        </div>
        <button
          type="button"
          className="btn-icon"
          onClick={closeWidget}
          aria-label="Close focus timer"
        >
          <X size={15} />
        </button>
      </div>

      <div className="focus-widget-clock-row">
        <span className="focus-widget-clock mono">{formatClock(remainingSeconds)}</span>
        <div className="focus-widget-actions">
          {!justFinished && (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={togglePause}
              aria-label={isRunning ? 'Pause timer' : 'Resume timer'}
            >
              {isRunning ? <Pause size={14} /> : <Play size={14} />}
              {isRunning ? 'Pause' : 'Resume'}
            </button>
          )}
          <button
            type="button"
            className="btn-icon"
            onClick={resetTimer}
            aria-label="Reset timer"
            title="Reset"
          >
            <RotateCcw size={15} />
          </button>
          {!justFinished && (
            <button
              type="button"
              className="btn-icon"
              onClick={finishEarly}
              aria-label="Finish and log focus session"
              title="Log session now"
            >
              <Check size={15} />
            </button>
          )}
        </div>
      </div>

      <div className="focus-widget-bar" aria-hidden="true">
        <div
          className="focus-widget-bar-fill"
          style={{ width: `${Math.min(100, progress * 100)}%` }}
        />
      </div>
    </aside>
  );
}
