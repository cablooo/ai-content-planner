import { toCsv, toIcs, toMarkdown } from '@shared/exporters';
import type { Plan } from '@shared/types';

export type ExportFormat = 'csv' | 'ics' | 'md';

const FORMATS: Record<ExportFormat, { type: string; render: (p: Plan) => string }> = {
  csv: { type: 'text/csv;charset=utf-8', render: toCsv },
  ics: { type: 'text/calendar;charset=utf-8', render: (p) => toIcs(p) },
  md: { type: 'text/markdown;charset=utf-8', render: toMarkdown },
};

export function fileName(plan: Plan, ext: string): string {
  const slug = plan.brief.businessName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'plan';
  return `${slug}-${plan.brief.weekStart}.${ext}`;
}

/** Builds the file in the browser and triggers a download. */
export function downloadPlan(plan: Plan, format: ExportFormat): void {
  const { type, render } = FORMATS[format];
  const url = URL.createObjectURL(new Blob([render(plan)], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName(plan, format);
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
