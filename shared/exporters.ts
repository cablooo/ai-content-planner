/** Export formats: CSV (bulk schedulers), iCalendar (.ics) and Markdown. */
import { PILLAR_LABELS, PLATFORM_INFO, publishedText } from './platforms';
import type { Plan } from './types';

const csvCell = (value: string) => (/[",\n\r]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value);

export function toCsv(plan: Plan): string {
  const header = ['Date', 'Time', 'Platform', 'Format', 'Pillar', 'Hook', 'Text', 'Call to action', 'Visual brief'];
  const rows = plan.posts.map((p) => [p.date, p.time, PLATFORM_INFO[p.platform].label, p.format, PILLAR_LABELS[p.pillar], p.hook, publishedText(p), p.cta, p.visual]);
  // BOM so Excel opens UTF-8 (Arabic) correctly
  return '﻿' + [header, ...rows].map((r) => r.map((v) => csvCell(String(v))).join(',')).join('\r\n');
}

const icsEscape = (s: string) => s.replaceAll('\\', '\\\\').replaceAll(';', '\\;').replaceAll(',', '\\,').replace(/\r?\n/g, '\\n');

/** RFC 5545 lines must be folded at 75 octets. */
function fold(line: string): string {
  const out: string[] = [];
  let rest = line;
  while (new TextEncoder().encode(rest).length > 75) {
    let cut = 74;
    while (new TextEncoder().encode(rest.slice(0, cut)).length > 74) cut--;
    out.push(rest.slice(0, cut));
    rest = ` ${rest.slice(cut)}`;
  }
  out.push(rest);
  return out.join('\r\n');
}

export function toIcs(plan: Plan, now = new Date()): string {
  const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const events = plan.posts.flatMap((p) => {
    const start = `${p.date.replaceAll('-', '')}T${p.time.replace(':', '')}00`;
    const [h, m] = p.time.split(':').map(Number);
    const endMinutes = h * 60 + m + 15;
    const end = `${p.date.replaceAll('-', '')}T${String(Math.floor(endMinutes / 60) % 24).padStart(2, '0')}${String(endMinutes % 60).padStart(2, '0')}00`;
    return [
      'BEGIN:VEVENT',
      `UID:${plan.id}-${p.id}@postwise`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${start}`,
      `DTEND:${end}`,
      `SUMMARY:${icsEscape(`${PLATFORM_INFO[p.platform].label} · ${p.format}: ${p.hook}`)}`,
      `DESCRIPTION:${icsEscape(`${publishedText(p)}\n\nCTA: ${p.cta}\nVisual: ${p.visual}`)}`,
      'END:VEVENT',
    ];
  });
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Postwise//Content plan//EN', 'CALSCALE:GREGORIAN', ...events, 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
}

export function toMarkdown(plan: Plan): string {
  const lines = [`# ${plan.brief.businessName} — content plan`, '', `Week of ${plan.brief.weekStart} · goal: ${plan.brief.goal} · tone: ${plan.brief.tone}`, ''];
  for (const p of plan.posts) {
    lines.push(`## ${p.date} ${p.time} · ${PLATFORM_INFO[p.platform].label} (${p.format})`, '', `**${p.hook}** — _${PILLAR_LABELS[p.pillar]}_`, '', publishedText(p), '', `- CTA: ${p.cta}`, `- Visual: ${p.visual}`, '');
  }
  return lines.join('\n');
}
