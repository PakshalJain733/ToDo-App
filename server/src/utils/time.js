/**
 * Timezone utilities using built-in Intl APIs.
 * All dates are stored in UTC in MongoDB; these helpers convert day boundaries
 * and day-key groupings for an explicit IANA timezone (e.g. "Asia/Kolkata").
 */

function isValidTimeZone(tz) {
  if (!tz || typeof tz !== 'string') return false;
  try {
    Intl.DateTimeFormat(undefined, { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

function resolveTimeZone(tz) {
  return isValidTimeZone(tz) ? tz : 'UTC';
}

/**
 * Returns local calendar date parts { year, month, day, hour, minute, second }
 * for a given UTC Date in the specified IANA timezone.
 */
function getZonedParts(date, timeZone) {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hour12: false,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
  const parts = {};
  for (const part of formatter.formatToParts(date)) {
    if (part.type !== 'literal') {
      parts[part.type] = Number(part.value);
    }
  }
  if (parts.hour === 24) parts.hour = 0;
  return parts;
}

/**
 * Formats a UTC Date as YYYY-MM-DD in the given IANA timezone.
 */
function formatDateKey(date, timeZone) {
  const { year, month, day } = getZonedParts(date, timeZone);
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/**
 * Computes the UTC offset in milliseconds (local - UTC) for a given instant in a timezone.
 */
function getTimeZoneOffsetMs(date, timeZone) {
  const p = getZonedParts(date, timeZone);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  const roundedUtc = Math.floor(date.getTime() / 1000) * 1000;
  return asUtc - roundedUtc;
}

/**
 * Converts a local calendar midnight (year, month 1-12, day 1-31) in `timeZone`
 * into its corresponding UTC Date.
 */
function zonedMidnightToUtc(year, month, day, timeZone) {
  const guessUtc = new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0));
  const offset1 = getTimeZoneOffsetMs(guessUtc, timeZone);
  const adjusted1 = new Date(guessUtc.getTime() - offset1);
  // Second pass handles DST transitions cleanly
  const offset2 = getTimeZoneOffsetMs(adjusted1, timeZone);
  return new Date(guessUtc.getTime() - offset2);
}

/**
 * Returns { start, end } UTC Dates representing the full local day containing `referenceDate`.
 * `end` is exclusive (start of next local day).
 */
function getDayBoundsUtc(referenceDate, timeZone) {
  const tz = resolveTimeZone(timeZone);
  const { year, month, day } = getZonedParts(referenceDate, tz);
  const start = zonedMidnightToUtc(year, month, day, tz);
  const nextDay = new Date(Date.UTC(year, month - 1, day + 1));
  const end = zonedMidnightToUtc(
    nextDay.getUTCFullYear(),
    nextDay.getUTCMonth() + 1,
    nextDay.getUTCDate(),
    tz
  );
  return { start, end };
}

/**
 * Returns an array of `days` date keys (YYYY-MM-DD) ending on today's local date,
 * plus the UTC start of the earliest day and exclusive UTC end of today.
 */
function getRecentDayWindow(days, referenceDate, timeZone) {
  const tz = resolveTimeZone(timeZone);
  const { year, month, day } = getZonedParts(referenceDate, tz);
  const keys = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(year, month - 1, day - i));
    keys.push(
      `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(
        d.getUTCDate()
      ).padStart(2, '0')}`
    );
  }
  const firstDay = new Date(Date.UTC(year, month - 1, day - (days - 1)));
  const start = zonedMidnightToUtc(
    firstDay.getUTCFullYear(),
    firstDay.getUTCMonth() + 1,
    firstDay.getUTCDate(),
    tz
  );
  const tomorrow = new Date(Date.UTC(year, month - 1, day + 1));
  const end = zonedMidnightToUtc(
    tomorrow.getUTCFullYear(),
    tomorrow.getUTCMonth() + 1,
    tomorrow.getUTCDate(),
    tz
  );
  return { keys, start, end, timeZone: tz };
}

/**
 * Shifts a YYYY-MM-DD key by `deltaDays`.
 */
function shiftDateKey(dateKey, deltaDays) {
  const [y, m, d] = dateKey.split('-').map(Number);
  const shifted = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return `${shifted.getUTCFullYear()}-${String(shifted.getUTCMonth() + 1).padStart(2, '0')}-${String(
    shifted.getUTCDate()
  ).padStart(2, '0')}`;
}

function escapeRegex(input) {
  return input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

module.exports = {
  isValidTimeZone,
  resolveTimeZone,
  getZonedParts,
  formatDateKey,
  getDayBoundsUtc,
  getRecentDayWindow,
  shiftDateKey,
  escapeRegex,
};
