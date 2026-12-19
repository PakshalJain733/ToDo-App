const WEEKDAYS = {
  sun: 0,
  sunday: 0,
  mon: 1,
  monday: 1,
  tue: 2,
  tues: 2,
  tuesday: 2,
  wed: 3,
  wednesday: 3,
  thu: 4,
  thur: 4,
  thurs: 4,
  thursday: 4,
  fri: 5,
  friday: 5,
  sat: 6,
  saturday: 6,
};

const PRIORITY_PATTERNS = [
  { regex: /(?:^|\s)!(high|medium|med|low)(?=\s|$)/i, map: (m) => m.toLowerCase() },
  { regex: /(?:^|\s)#(high|medium|med|low)(?=\s|$)/i, map: (m) => m.toLowerCase() },
  { regex: /(?:^|\s)p([123])(?=\s|$)/i, map: (m) => ({ 1: 'high', 2: 'medium', 3: 'low' })[m] },
];

function normalizePriority(val) {
  if (val === 'med') return 'medium';
  return val;
}

function parseTimeToken(raw) {
  // Matches: 5pm, 5:30pm, 17:00, 9am, 12:15 pm
  const m = raw.match(/^(?:at\s+)?(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/i);
  if (!m) return null;
  let hours = Number(m[1]);
  const minutes = m[2] ? Number(m[2]) : 0;
  const meridiem = m[3] ? m[3].toLowerCase() : null;

  if (minutes < 0 || minutes > 59) return null;
  if (meridiem) {
    if (hours < 1 || hours > 12) return null;
    if (meridiem === 'pm' && hours !== 12) hours += 12;
    if (meridiem === 'am' && hours === 12) hours = 0;
  } else {
    // Only treat bare numbers as hours when HH:MM format is given
    if (!m[2]) return null;
    if (hours < 0 || hours > 23) return null;
  }
  return { hours, minutes };
}

/**
 * Parses natural-language quick-add task input into structured fields.
 * Examples:
 *  - "Submit report tomorrow 5pm !high"
 *  - "Dentist Fri 10:30am #low"
 *  - "Pay rent in 3 days"
 *  - "Team standup today 9:15am p1"
 */
export function parseQuickAdd(input, now = new Date()) {
  const original = String(input || '').trim();
  if (!original) {
    return { title: '', priority: null, dueDate: null, hasParsedTokens: false };
  }

  let working = ` ${original} `;
  let priority = null;
  let targetDate = null;
  let timeParts = null;

  // 1. Extract priority (!high, #low, p1/p2/p3)
  for (const rule of PRIORITY_PATTERNS) {
    const match = working.match(rule.regex);
    if (match) {
      priority = normalizePriority(rule.map(match[1]));
      working = working.replace(match[0], ' ');
      break;
    }
  }

  // 2. Extract relative "in X days/hours/weeks"
  const inMatch = working.match(/\bin\s+(\d+)\s*(hour|hours|hr|hrs|day|days|week|weeks)\b/i);
  if (inMatch) {
    const amount = Number(inMatch[1]);
    const unit = inMatch[2].toLowerCase();
    const d = new Date(now.getTime());
    if (unit.startsWith('h')) {
      d.setHours(d.getHours() + amount);
      targetDate = d;
      timeParts = { hours: d.getHours(), minutes: d.getMinutes() };
    } else if (unit.startsWith('d')) {
      d.setDate(d.getDate() + amount);
      targetDate = d;
    } else if (unit.startsWith('w')) {
      d.setDate(d.getDate() + amount * 7);
      targetDate = d;
    }
    working = working.replace(inMatch[0], ' ');
  }

  // 3. Extract explicit YYYY-MM-DD date
  if (!targetDate) {
    const isoMatch = working.match(/\b(\d{4})-(\d{2})-(\d{2})\b/);
    if (isoMatch) {
      const y = Number(isoMatch[1]);
      const mo = Number(isoMatch[2]) - 1;
      const day = Number(isoMatch[3]);
      const d = new Date(now.getTime());
      d.setFullYear(y, mo, day);
      if (d.getMonth() === mo && d.getDate() === day) {
        targetDate = d;
        working = working.replace(isoMatch[0], ' ');
      }
    }
  }

  // 4. Extract today / tomorrow / tonight / weekday
  if (!targetDate) {
    const relMatch = working.match(
      /\b(today|tomorrow|tmr|tonight|monday|mon|tuesday|tues|tue|wednesday|wed|thursday|thurs|thur|thu|friday|fri|saturday|sat|sunday|sun)\b/i
    );
    if (relMatch) {
      const word = relMatch[1].toLowerCase();
      const d = new Date(now.getTime());
      if (word === 'today') {
        targetDate = d;
      } else if (word === 'tonight') {
        targetDate = d;
        timeParts = { hours: 20, minutes: 0 };
      } else if (word === 'tomorrow' || word === 'tmr') {
        d.setDate(d.getDate() + 1);
        targetDate = d;
      } else if (WEEKDAYS[word] !== undefined) {
        const desired = WEEKDAYS[word];
        const current = d.getDay();
        let diff = desired - current;
        if (diff <= 0) diff += 7;
        d.setDate(d.getDate() + diff);
        targetDate = d;
      }
      working = working.replace(relMatch[0], ' ');
    }
  }

  // 5. Extract time (e.g. "at 5pm", "5:30pm", "17:00", "9 am")
  const timeMatch = working.match(
    /(?:\bat\s+)?(\d{1,2}:\d{2}\s*(?:am|pm)?|\d{1,2}\s*(?:am|pm))\b/i
  );
  if (timeMatch) {
    const parsedTime = parseTimeToken(timeMatch[0].trim());
    if (parsedTime) {
      timeParts = parsedTime;
      working = working.replace(timeMatch[0], ' ');
    }
  }

  // Combine date + time into final Date
  let dueDate = null;
  if (targetDate || timeParts) {
    dueDate = targetDate ? new Date(targetDate.getTime()) : new Date(now.getTime());
    if (timeParts) {
      dueDate.setHours(timeParts.hours, timeParts.minutes, 0, 0);
      // If only a time was specified and it already passed today, bump to tomorrow
      if (!targetDate && dueDate.getTime() <= now.getTime()) {
        dueDate.setDate(dueDate.getDate() + 1);
      }
    } else if (!inMatch) {
      // Default bare dates ("tomorrow", "Fri", "2026-12-25") to 09:00 local time
      dueDate.setHours(9, 0, 0, 0);
    }
  }

  const title = working
    .replace(/\s+/g, ' ')
    .replace(/\s+(at|on|by)$/i, '')
    .trim();

  return {
    title: title || original,
    priority,
    dueDate,
    hasParsedTokens: Boolean(priority || dueDate),
  };
}
