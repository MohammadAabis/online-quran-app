export const browserTimezone = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
};

export const allTimezones = () => {
  try {
    return Intl.supportedValuesOf('timeZone');
  } catch {
    return ['UTC', 'Asia/Karachi', 'Asia/Dubai', 'Asia/Riyadh', 'Europe/London', 'America/New_York', 'America/Chicago', 'America/Los_Angeles', 'Australia/Sydney'];
  }
};

const safeTz = (tz) => {
  try {
    Intl.DateTimeFormat('en', { timeZone: tz });
    return tz;
  } catch {
    return browserTimezone();
  }
};

/** "3:00 PM" in the given zone. */
export const fmtTime = (iso, tz) =>
  new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: safeTz(tz) }).format(new Date(iso));

/** "3:00 PM PKT" */
export const fmtTimeZone = (iso, tz) =>
  new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZoneName: 'short', timeZone: safeTz(tz) }).format(new Date(iso));

/** "Mon, 12 Nov" */
export const fmtDay = (iso, tz) =>
  new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: safeTz(tz) }).format(new Date(iso));

export const fmtDateTime = (iso, tz) =>
  iso
    ? new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: safeTz(tz) }).format(new Date(iso))
    : '—';

/** Formats a plain YYYY-MM-DD date without timezone shifting. */
export const fmtDate = (ymd) => {
  if (!ymd) return '—';
  const [y, m, d] = ymd.split('-').map(Number);
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(
    new Date(Date.UTC(y, m - 1, d)),
  );
};

export const fmtMonth = (ymd) => {
  if (!ymd) return '—';
  const [y, m] = ymd.split('-').map(Number);
  return new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(y, m - 1, 1)));
};

/** Wall-clock "HH:MM" → "3:00 PM" (no timezone conversion). */
export const fmtClock = (hhmm) => {
  if (!hhmm) return '';
  const [h, m] = hhmm.split(':').map(Number);
  const suffix = h >= 12 ? 'PM' : 'AM';
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${suffix}`;
};

export const todayIn = (tz) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: safeTz(tz), year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());

export const DAY_LABELS = { 1: 'Mon', 2: 'Tue', 3: 'Wed', 4: 'Thu', 5: 'Fri', 6: 'Sat', 7: 'Sun' };

export const describeDays = (days = []) => {
  const s = [...days].sort().join(',');
  if (s === '1,2,3,4,5,6,7') return 'Daily';
  if (s === '1,2,3,4,5') return 'Mon – Fri';
  if (s === '1,2,3,4,5,6') return 'Mon – Sat';
  return days.map((d) => DAY_LABELS[d]).join(', ');
};

export function splitDuration(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  return {
    days: Math.floor(total / 86400),
    hours: Math.floor((total % 86400) / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
  };
}
