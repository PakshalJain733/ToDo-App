export function WeeklyHeatmap({ cells = [] }) {
  return (
    <div className="heatmap-wrap">
      <div className="heatmap-grid" role="img" aria-label="28-day task completion heatmap">
        {cells.map((cell) => (
          <div
            key={cell.date}
            className={`heatmap-cell level-${cell.level}`}
            title={`${cell.weekday}, ${cell.label}: ${cell.count} completed`}
          />
        ))}
      </div>
      <div className="heatmap-legend" aria-hidden="true">
        <span>Less</span>
        {[0, 1, 2, 3, 4].map((lvl) => (
          <span key={lvl} className={`heatmap-cell level-${lvl}`} />
        ))}
        <span>More</span>
      </div>
    </div>
  );
}
