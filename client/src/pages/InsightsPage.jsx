import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Flame } from 'lucide-react';
import { useInsights } from '../hooks/useInsights';
import { InsightsSkeleton } from '../components/Skeletons';
import { useTheme } from '../context/ThemeContext';

export function InsightsPage() {
  const { data, isLoading, isError, error } = useInsights();
  const { theme } = useTheme();

  const barColor = theme === 'dark' ? '#2DD4BF' : '#0F766E';
  const gridColor = theme === 'dark' ? '#26302D' : '#E8E5DE';
  const tickColor = theme === 'dark' ? '#8A928D' : '#7E7A72';

  return (
    <div>
      <header style={{ marginBottom: 24 }}>
        <h1 className="display-title">Insights</h1>
        <p className="today-meta">
          Your personal momentum {data?.timeZone ? `· ${data.timeZone}` : ''}
        </p>
      </header>

      {isError && (
        <div className="alert alert-error" role="alert">
          {error?.message || 'Could not load insights.'}
        </div>
      )}

      {isLoading ? (
        <InsightsSkeleton />
      ) : data ? (
        <>
          <section className="stats-grid" aria-label="Personal summary statistics">
            <div className="card stat-card">
              <div className="stat-label">Completed this week</div>
              <div className="stat-value">{data.summary.completedThisWeek}</div>
              <div className="stat-sub">
                {data.summary.completedTotal} total completed
              </div>
            </div>

            <div className="card stat-card">
              <div className="stat-label">On-time rate</div>
              <div className="stat-value">
                {data.summary.onTimeRate === null ? '—' : `${data.summary.onTimeRate}%`}
              </div>
              <div className="stat-sub">
                {data.summary.completedWithDueDate === 0
                  ? 'Complete a task with a due date'
                  : `${data.summary.completedOnTime} of ${data.summary.completedWithDueDate} on time`}
              </div>
            </div>

            <div className="card stat-card">
              <div className="stat-label">Current streak</div>
              <div
                className="stat-value"
                style={{ display: 'flex', alignItems: 'center', gap: 8 }}
              >
                <Flame
                  size={28}
                  style={{ color: data.summary.currentStreak > 0 ? 'var(--priority-high)' : 'var(--text-muted)' }}
                  aria-hidden="true"
                />
                <span>
                  {data.summary.currentStreak}{' '}
                  <span style={{ fontSize: '1.1rem', color: 'var(--text-secondary)' }}>
                    {data.summary.currentStreak === 1 ? 'day' : 'days'}
                  </span>
                </span>
              </div>
              <div className="stat-sub">
                Consecutive days with completions
              </div>
            </div>
          </section>

          <section className="card" style={{ padding: 24, marginBottom: 24 }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'baseline',
                justifyContent: 'space-between',
                marginBottom: 18,
              }}
            >
              <h2 className="section-title">Completed last 7 days</h2>
              <span className="muted" style={{ fontSize: '0.82rem' }}>
                Grouped in your local timezone
              </span>
            </div>

            <div style={{ width: '100%', height: 260 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.weeklyChart} margin={{ top: 6, right: 8, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridColor} />
                  <XAxis
                    dataKey="label"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: tickColor, fontSize: 12 }}
                  />
                  <YAxis
                    allowDecimals={false}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: tickColor, fontSize: 12 }}
                  />
                  <Tooltip
                    cursor={{ fill: theme === 'dark' ? 'rgba(255,255,255,0.04)' : 'rgba(15,118,110,0.06)' }}
                    contentStyle={{
                      background: theme === 'dark' ? '#161D1B' : '#FFFFFF',
                      border: `1px solid ${gridColor}`,
                      borderRadius: 10,
                      fontSize: 13,
                      color: theme === 'dark' ? '#F2F1ED' : '#1A1917',
                    }}
                  />
                  <Bar dataKey="completed" name="Completed" fill={barColor} radius={[8, 8, 2, 2]} maxBarSize={44} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className="card" style={{ padding: 22 }}>
            <h2 className="section-title" style={{ marginBottom: 14 }}>
              Open tasks by priority
            </h2>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
              <div className="chip chip-high" style={{ padding: '7px 14px', fontSize: '0.85rem' }}>
                High: {data.priorityBreakdown.high}
              </div>
              <div className="chip chip-medium" style={{ padding: '7px 14px', fontSize: '0.85rem' }}>
                Medium: {data.priorityBreakdown.medium}
              </div>
              <div className="chip chip-low" style={{ padding: '7px 14px', fontSize: '0.85rem' }}>
                Low: {data.priorityBreakdown.low}
              </div>
              <div className="chip chip-overdue" style={{ padding: '7px 14px', fontSize: '0.85rem' }}>
                Overdue: {data.summary.overdueCount}
              </div>
            </div>
          </section>
        </>
      ) : null}
    </div>
  );
}
