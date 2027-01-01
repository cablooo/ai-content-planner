import { addDays, parseDate } from '@shared/dates';
import { dateLocale, getLang, tr } from './i18n';

const dayMonth = () => new Intl.DateTimeFormat(dateLocale(), { day: 'numeric', month: 'short' });
const dayMonthYear = () => new Intl.DateTimeFormat(dateLocale(), { day: 'numeric', month: 'short', year: 'numeric' });

/** "6 – 12 Dec 2026" */
export function weekRange(start: string): string {
  return dayMonth().formatRange(parseDate(start), parseDate(addDays(start, 6))) + ` ${parseDate(addDays(start, 6)).getFullYear()}`;
}

export const shortDate = (key: string) => dayMonthYear().format(parseDate(key));

/** "14:05" → "2:05 pm" */
export function clock(time: string): string {
  const [h, m] = time.split(':').map(Number);
  const suffix = getLang() === 'ar' ? (h < 12 ? 'ص' : 'م') : h < 12 ? 'am' : 'pm';
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${suffix}`;
}

export function timeAgo(iso: string, now = Date.now()): string {
  const s = Math.max(0, (now - new Date(iso).getTime()) / 1000);
  if (s < 60) return tr('just now');
  if (s < 3600) return tr('{n} min ago', { n: Math.floor(s / 60) });
  if (s < 86400) return tr('{n} h ago', { n: Math.floor(s / 3600) });
  return tr('{n} d ago', { n: Math.floor(s / 86400) });
}
