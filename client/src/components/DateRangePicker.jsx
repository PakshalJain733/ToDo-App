import { DATE_PRESETS } from '../utils/datePresets';

export function DateRangePicker({ preset, customFrom, customTo, onSelectPreset, onCustomChange }) {
  return (
    <div className="date-picker">
      <div className="date-presets" role="group" aria-label="Date range presets">
        {DATE_PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            className={`date-preset-btn ${preset === p.id ? 'active' : ''}`}
            onClick={() => onSelectPreset(preset === p.id ? '' : p.id)}
          >
            {p.label}
          </button>
        ))}
      </div>

      {preset === 'custom' && (
        <div className="date-custom-grid">
          <label className="field">
            <span className="field-label" style={{ fontSize: '0.76rem' }}>
              From
            </span>
            <input
              type="date"
              className="input"
              style={{ padding: '7px 10px', fontSize: '0.84rem' }}
              value={customFrom}
              onChange={(e) => onCustomChange({ from: e.target.value, to: customTo })}
            />
          </label>
          <label className="field">
            <span className="field-label" style={{ fontSize: '0.76rem' }}>
              To
            </span>
            <input
              type="date"
              className="input"
              style={{ padding: '7px 10px', fontSize: '0.84rem' }}
              value={customTo}
              onChange={(e) => onCustomChange({ from: customFrom, to: e.target.value })}
            />
          </label>
        </div>
      )}
    </div>
  );
}
