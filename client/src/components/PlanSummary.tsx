import { CalendarDays, Check, ClipboardCopy, FileSpreadsheet, FileText } from 'lucide-react';
import { useState } from 'react';
import { toMarkdown } from '@shared/exporters';
import { PILLAR_LABELS, PLATFORM_INFO, publishedText } from '@shared/platforms';
import { PILLARS, PLATFORMS, type Plan } from '@shared/types';
import { downloadPlan, type ExportFormat } from '../lib/files';
import { tr } from '../lib/i18n';
import { PILLAR_STYLE } from '../lib/pillars';
import { PlatformMark } from './PlatformMark';

const EXPORTS: { format: ExportFormat; label: string; hint: string; icon: typeof FileText }[] = [
  { format: 'csv', label: 'CSV', hint: 'Buffer, Hootsuite, Excel', icon: FileSpreadsheet },
  { format: 'ics', label: 'Calendar file', hint: 'Google / Apple / Outlook', icon: CalendarDays },
  { format: 'md', label: 'Markdown', hint: 'Docs & Notion', icon: FileText },
];

export function ExportBar({ plan }: { plan: Plan }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {EXPORTS.map(({ format, label, hint, icon: Icon }) => (
        <button
          key={format}
          type="button"
          title={tr('Download .{format} ({hint})', { format, hint })}
          onClick={() => downloadPlan(plan, format)}
          className="flex items-center gap-1.5 rounded-lg border border-line bg-card px-3 py-2 text-sm font-medium transition hover:border-ink/30 hover:shadow-sm"
        >
          <Icon className="size-4 text-coral" /> {tr(label)}
        </button>
      ))}
      <button
        type="button"
        onClick={async () => {
          await navigator.clipboard.writeText(toMarkdown(plan));
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        }}
        className="flex items-center gap-1.5 rounded-lg bg-ink px-3 py-2 text-sm font-medium text-white transition hover:bg-ink-2"
      >
        {copied ? <Check className="size-4" /> : <ClipboardCopy className="size-4" />}
        {copied ? tr('Copied') : tr('Copy all')}
      </button>
    </div>
  );
}

/** Mix of platforms and content pillars, so the balance of the week is visible at a glance. */
export function PlanSummary({ plan }: { plan: Plan }) {
  const total = plan.posts.length || 1;
  const platforms = PLATFORMS.map((p) => ({ p, n: plan.posts.filter((x) => x.platform === p).length })).filter((x) => x.n > 0);
  const pillars = PILLARS.map((p) => ({ p, n: plan.posts.filter((x) => x.pillar === p).length })).filter((x) => x.n > 0);
  const over = plan.posts.filter((p) => publishedText(p).length > PLATFORM_INFO[p.platform].maxChars).length;

  return (
    <div className="grid gap-3 sm:grid-cols-[auto_1fr_1fr]">
      <div className="rounded-2xl border border-line bg-card px-4 py-3">
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">{tr('Posts')}</p>
        <p className="font-display text-3xl font-bold leading-none tabular-nums">{plan.posts.length}</p>
        <p className={over ? 'mt-1 text-xs font-semibold text-warn' : 'mt-1 text-xs text-ok'}>{over ? tr('{n} over the limit', { n: over }) : tr('All within limits')}</p>
      </div>

      <div className="rounded-2xl border border-line bg-card px-4 py-3">
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">{tr('Platform mix')}</p>
        <div className="mt-2 flex h-2 overflow-hidden rounded-full" role="img" aria-label={platforms.map(({ p, n }) => `${tr(PLATFORM_INFO[p].label)} ${n}`).join(', ')}>
          {platforms.map(({ p, n }) => (
            <span key={p} style={{ width: `${(n / total) * 100}%`, background: PLATFORM_INFO[p].color }} className="border-e-2 border-card last:border-0" />
          ))}
        </div>
        <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
          {platforms.map(({ p, n }) => (
            <span key={p} className="flex items-center gap-1.5 text-xs text-ink-soft">
              <PlatformMark platform={p} size="sm" /> {n}
            </span>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-line bg-card px-4 py-3">
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">{tr('Content pillars')}</p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {pillars.map(({ p, n }) => (
            <span key={p} className="rounded-md px-2 py-0.5 text-xs font-semibold" style={{ background: PILLAR_STYLE[p].bg, color: PILLAR_STYLE[p].fg }}>
              {tr(PILLAR_LABELS[p])} · {n}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
