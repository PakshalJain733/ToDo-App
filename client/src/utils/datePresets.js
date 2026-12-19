import { getBrowserTimeZone } from './time.js';

function startOfLocalDay(date) {
  const d = new Date(date.getTime());
  d.setHours(0, 0, 0, 0);
  return d;
}

function endOfLocalDay(date) {
  const d = new Date(date.getTime());
  d.setHours(23, 59, 59, 999);
  return d;
}

export const DATE_PRESETS = [
  { id: 'today', label: 'Today' },
  { id: 'this_week', label: 'This week' },
  { id: 'next_7', label: 'Next 7 days' },
  { id: 'custom', label: 'Custom' },
];

/**
 * Returns ISO { dueFrom, dueTo, tz, label } using the user's local day boundaries.
 */
export function getDatePresetRange(presetId, now = new Date(), custom = {}) {
  const tz = getBrowserTimeZone();

  if (presetId === 'today') {
    return {
      dueFrom: startOfLocalDay(now).toISOString(),
      dueTo: endOfLocalDay(now).toISOString(),
      tz,
      label: 'Today',
    };
  }

  if (presetId === 'this_week') {
    const start = startOfLocalDay(now);
    const day = start.getDay(); // 0 = Sun
    const diffToMonday = day === 0 ? -6 : 1 - day;
    start.setDate(start.getDate() + diffToMonday);
    const end = new Date(start.getTime());
    end.setDate(end.getDate() + 6);
    end.setHours(23, 59, 59, 999);
    return {
      dueFrom: start.toISOString(),
      dueTo: end.toISOString(),
      tz,
      label: 'This week',
    };
  }

  if (presetId === 'next_7') {
    const start = startOfLocalDay(now);
    const end = startOfLocalDay(now);
    end.setDate(end.getDate() + 6);
    end.setHours(23, 59, 59, 999);
    return {
      dueFrom: start.toISOString(),
      dueTo: end.toISOString(),
      tz,
      label: 'Next 7 days',
    };
  }

  if (presetId === 'custom') {
    const fromDate = custom.from ? new Date(`${custom.from}T00:00:00`) : null;
    const toDate = custom.to ? new Date(`${custom.to}T23:59:59.999`) : null;
    const validFrom = fromDate && !Number.isNaN(fromDate.getTime()) ? fromDate : null;
    const validTo = toDate && !Number.isNaN(toDate.getTime()) ? toDate : null;

    let label = 'Custom range';
    if (custom.from && custom.to) label = `${custom.from} → ${custom.to}`;
    else if (custom.from) label = `From ${custom.from}`;
    else if (custom.to) label = `Until ${custom.to}`;

    return {
      dueFrom: validFrom ? validFrom.toISOString() : undefined,
      dueTo: validTo ? validTo.toISOString() : undefined,
      tz,
      label,
    };
  }

  return { dueFrom: undefined, dueTo: undefined, tz, label: '' };
}
