import type { DragEvent } from 'react';
import { PILLAR_LABELS, PLATFORM_INFO, publishedText } from '@shared/platforms';
import type { Post } from '@shared/types';
import { cx } from '../lib/cx';
import { clock } from '../lib/format';
import { tr } from '../lib/i18n';
import { PILLAR_STYLE } from '../lib/pillars';
import { PlatformMark } from './PlatformMark';

export function PillarTag({ pillar }: { pillar: Post['pillar'] }) {
  const s = PILLAR_STYLE[pillar];
  return (
    <span className="inline-block rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide" style={{ background: s.bg, color: s.fg }}>
      {tr(PILLAR_LABELS[pillar])}
    </span>
  );
}

export function CharMeter({ post, compact }: { post: Post; compact?: boolean }) {
  const used = publishedText(post).length;
  const max = PLATFORM_INFO[post.platform].maxChars;
  const ratio = Math.min(1, used / max);
  const over = used > max;
  return (
    <div className={cx('flex items-center gap-2', compact ? 'text-[10px]' : 'text-xs')}>
      <div className="h-1 flex-1 overflow-hidden rounded-full bg-line">
        <div className={cx('h-full rounded-full', over ? 'bg-warn' : ratio > 0.9 ? 'bg-coral' : 'bg-ink-soft/50')} style={{ width: `${Math.max(4, ratio * 100)}%` }} />
      </div>
      <span className={cx('tabular-nums', over ? 'font-semibold text-warn' : 'text-muted')}>
        <bdi dir="ltr">
          {used.toLocaleString('en')}/{max.toLocaleString('en')}
        </bdi>
      </span>
    </div>
  );
}

export function PostCard({ post, selected, onSelect, onDragStart }: { post: Post; selected: boolean; onSelect: () => void; onDragStart: (e: DragEvent) => void }) {
  return (
    <button
      type="button"
      draggable
      onDragStart={onDragStart}
      onClick={onSelect}
      aria-pressed={selected}
      className={cx(
        'group block w-full animate-in cursor-grab rounded-xl border bg-card p-2.5 text-start shadow-[0_1px_0_rgba(22,20,43,0.04)] transition active:cursor-grabbing',
        selected ? 'border-coral ring-2 ring-coral/25' : 'border-line hover:-translate-y-0.5 hover:border-ink-soft/30 hover:shadow-md',
      )}
      style={{ borderTop: `3px solid ${PLATFORM_INFO[post.platform].color}` }}
    >
      <div className="flex items-center gap-1.5">
        <PlatformMark platform={post.platform} size="sm" />
        <span className="whitespace-nowrap text-[11px] font-semibold tabular-nums text-ink">{clock(post.time)}</span>
      </div>
      <p dir="auto" className="mt-2 line-clamp-3 text-[13px] font-semibold leading-snug text-ink">
        {post.hook}
      </p>
      <p className="mt-1.5 truncate text-[11px] text-muted">{tr(post.format)}</p>
      <div className="mt-2">
        <PillarTag pillar={post.pillar} />
      </div>
      <div className="mt-2.5">
        <CharMeter post={post} compact />
      </div>
    </button>
  );
}
