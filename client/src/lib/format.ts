import { addDays, parseDate } from '@shared/dates';

const dayMonth = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' });
const dayMonthYear = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

/** "6 – 12 Dec 2026" */
export function weekRange(start: string): string {
  return dayMonth.formatRange(parseDate(start), parseDate(addDays(start, 6))) + ` ${parseDate(addDays(start, 6)).getFullYear()}`;
}

export const shortDate = (key: string) => dayMonthYear.format(parseDate(key));

/** "14:05" → "2:05 pm" */
export function clock(time: string): string {
  const [h, m] = time.split(':').map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;
}

export function timeAgo(iso: string, now = Date.now()): string {
  const s = Math.max(0, (now - new Date(iso).getTime()) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return `${Math.floor(s / 86400)} d ago`;
}
