import { weekday } from '@shared/dates';
import { PLATFORM_INFO } from '@shared/platforms';
import type { Plan, Post } from '@shared/types';
import { cx } from '../lib/cx';
import { clock, shortDate } from '../lib/format';
import { dateLocale, tr } from '../lib/i18n';
import { CharMeter, PillarTag } from './PostCard';
import { PlatformMark } from './PlatformMark';

/** Caption paragraphs with per-paragraph direction, so bilingual posts read correctly. */
export function CaptionText({ caption }: { caption: string }) {
  return (
    <>
      {caption.split(/\n{2,}/).map((para, i) =>
        para.trim() === '—' ? (
          <hr key={i} className="mx-auto w-8 border-line" />
        ) : (
          <p key={i} dir="auto" className="whitespace-pre-line text-start">
            {para}
          </p>
        ),
      )}
    </>
  );
}

function ReviewCard({ post, selected, onSelect }: { post: Post; selected: boolean; onSelect: () => void }) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={cx('flex animate-in flex-col rounded-2xl border bg-card p-4 text-start transition hover:shadow-md', selected ? 'border-coral ring-2 ring-coral/25' : 'border-line')}
    >
      <div className="flex w-full items-center gap-2.5">
        <PlatformMark platform={post.platform} />
        <div className="min-w-0">
          <p className="text-sm font-semibold">
            {weekday(post.date, dateLocale())} · {clock(post.time)}
          </p>
          <p className="text-xs text-muted">
            {tr(PLATFORM_INFO[post.platform].label)} {tr(post.format).toLowerCase()} · {shortDate(post.date)}
          </p>
        </div>
        <span className="ms-auto">
          <PillarTag pillar={post.pillar} />
        </span>
      </div>
      <p dir="auto" className="mt-3 w-full text-start font-semibold leading-snug">
        {post.hook}
      </p>
      <div className="mt-2 w-full space-y-2 text-sm leading-relaxed text-ink-soft">
        <CaptionText caption={post.caption} />
      </div>
      <p className="mt-2 text-sm font-medium text-lilac-deep">{post.hashtags.map((h) => `#${h}`).join(' ')}</p>
      <div className="mt-auto w-full pt-3">
        <div className="border-t border-line pt-3">
          <CharMeter post={post} />
        </div>
      </div>
    </button>
  );
}

/** Review view: every post with its full text, in schedule order. */
export function PostList({ plan, selectedId, onSelect }: { plan: Plan; selectedId: string | null; onSelect: (id: string) => void }) {
  return (
    <div className="grid gap-3 lg:grid-cols-2 2xl:grid-cols-3">
      {plan.posts.map((p) => (
        <ReviewCard key={p.id} post={p} selected={p.id === selectedId} onSelect={() => onSelect(p.id)} />
      ))}
    </div>
  );
}
