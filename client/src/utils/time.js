export function getBrowserTimeZone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

export function getTodayIsoRange() {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const end = new Date(start.getTime());
  end.setDate(end.getDate() + 1);
  return {
    dueFrom: start.toISOString(),
    dueTo: end.toISOString(),
  };
}

export function formatShortDateTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(d);
}

export function formatTimeOnly(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return new Intl.DateTimeFormat(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  }).format(d);
}

export function toLocalDateTimeInput(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export function formatRelativeDue(dueIso, status, nowMs = Date.now()) {
  if (!dueIso) return null;
  const dueMs = new Date(dueIso).getTime();
  const diffMs = dueMs - nowMs;
  const absSec = Math.round(Math.abs(diffMs) / 1000);
  const absMin = Math.round(absSec / 60);
  const absHours = Math.round(absMin / 60);
  const absDays = Math.round(absHours / 24);

  if (status === 'completed') {
    return { label: formatShortDateTime(dueIso), isOverdue: false };
  }

  if (diffMs < 0) {
    // Pending task past due
    if (absMin < 1) return { label: 'just missed', isOverdue: true };
    if (absMin < 60) return { label: `${absMin}m late`, isOverdue: true };
    if (absHours < 24) {
      return { label: `${absHours} ${absHours === 1 ? 'hour' : 'hours'} late`, isOverdue: true };
    }
    return { label: `${absDays} ${absDays === 1 ? 'day' : 'days'} late`, isOverdue: true };
  }

  // Upcoming pending task
  if (absMin < 1) return { label: 'due now', isOverdue: false };
  if (absMin < 60) return { label: `in ${absMin}m`, isOverdue: false };
  if (absHours < 24) {
    return { label: `in ${absHours} ${absHours === 1 ? 'hour' : 'hours'}`, isOverdue: false };
  }
  return { label: `in ${absDays} ${absDays === 1 ? 'day' : 'days'}`, isOverdue: false };
}

export function getDayBucket(iso) {
  if (!iso) return 'anytime';
  const hour = new Date(iso).getHours();
  if (hour < 12) return 'morning';
  if (hour < 18) return 'afternoon';
  return 'evening';
}

export function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export function formatHeaderDate() {
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  }).format(new Date());
}
