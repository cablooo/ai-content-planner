import { ChevronDown, History } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { Plan } from '@shared/types';
import { cx } from '../lib/cx';
import { timeAgo, weekRange } from '../lib/format';
import { tr } from '../lib/i18n';

export function HistoryMenu({ plans, currentId, onOpen }: { plans: Plan[]; currentId: string | null; onOpen: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);

  if (plans.length === 0) return null;
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-1.5 rounded-lg border border-line bg-card px-3 py-2 text-sm font-medium transition hover:border-ink/30"
      >
        <History className="size-4 text-muted" /> {tr('Saved plans')}
        <span className="rounded-full bg-lilac px-1.5 text-[11px] font-semibold text-lilac-deep">{plans.length}</span>
        <ChevronDown className={cx('size-4 text-muted transition', open && 'rotate-180')} />
      </button>
      {open && (
        <div className="absolute end-0 z-20 mt-2 w-72 animate-in overflow-hidden rounded-xl border border-line bg-card p-1 shadow-xl">
          {plans.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                onOpen(p.id);
                setOpen(false);
              }}
              className={cx('block w-full rounded-lg px-3 py-2 text-start transition hover:bg-canvas', p.id === currentId && 'bg-lilac/60')}
            >
              <span className="block truncate text-sm font-semibold">{p.brief.businessName}</span>
              <span className="block text-xs text-muted">
                {weekRange(p.brief.weekStart)} · {tr('{n} posts', { n: p.posts.length })} · {timeAgo(p.createdAt)}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
