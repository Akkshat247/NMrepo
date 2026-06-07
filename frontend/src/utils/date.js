/**
 * Format helpers for note timestamps. The API returns MySQL DATETIME strings
 * ("YYYY-MM-DD HH:MM:SS" in the server's local time); we parse them safely on
 * both iOS and Android (which dislike that format in `new Date()`).
 */

function parse(value) {
  if (!value) return null;
  if (value instanceof Date) return value;
  // Normalize "YYYY-MM-DD HH:MM:SS" -> ISO so Date can parse it everywhere.
  const iso = String(value).replace(' ', 'T');
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** "Just now", "5m ago", "3h ago", "2d ago", or a date for older items. */
export function relativeTime(value) {
  const d = parse(value);
  if (!d) return '';
  const diff = Date.now() - d.getTime();
  const sec = Math.round(diff / 1000);
  const min = Math.round(sec / 60);
  const hr = Math.round(min / 60);
  const day = Math.round(hr / 24);

  if (sec < 45) return 'Just now';
  if (min < 60) return `${min}m ago`;
  if (hr < 24) return `${hr}h ago`;
  if (day < 7) return `${day}d ago`;
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

/** "Jun 5, 2026" style absolute date. */
export function shortDate(value) {
  const d = parse(value);
  if (!d) return '';
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

/** "Jun 6, 2026 · 2:30 PM" — exact date plus clock time with AM/PM. */
export function dateTime(value) {
  const d = parse(value);
  if (!d) return '';
  const date = d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  const time = d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit', hour12: true });
  return `${date} · ${time}`;
}

export default { relativeTime, shortDate, dateTime };
