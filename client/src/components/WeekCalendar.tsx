import { useState } from 'react';
import { dateKey, parseDate, weekDates } from '@shared/dates';
import type { Plan, Post } from '@shared/types';
import { cx } from '../lib/cx';
import { dateLocale, tr } from '../lib/i18n';
import { PostCard } from './PostCard';

interface Props {
  plan: Plan;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onMove: (id: string, date: string) => void;
}

/** Seven day columns; posts can be dragged to another day (or moved from the editor). */
export function WeekCalendar({ plan, selectedId, onSelect, onMove }: Props) {
  const [over, setOver] = useState<string | null>(null);
  const today = dateKey(new Date());
  const days = weekDates(plan.brief.weekStart);
  const weekdayFmt = new Intl.DateTimeFormat(dateLocale(), { weekday: 'short' });

  return (
    <div className="thin-scroll overflow-x-auto pb-2">
      <div className="grid min-w-[980px] grid-cols-7 gap-2">
        {days.map((day) => {
          const posts = plan.posts.filter((p) => p.date === day);
          const d = parseDate(day);
          return (
            <section
              key={day}
              aria-label={`${weekdayFmt.format(d)} ${d.getDate()}`}
              onDragOver={(e) => {
                e.preventDefault();
                setOver(day);
              }}
              onDragLeave={() => setOver((o) => (o === day ? null : o))}
              onDrop={(e) => {
                e.preventDefault();
                setOver(null);
                const id = e.dataTransfer.getData('text/plain');
                if (id) onMove(id, day);
              }}
              className={cx('flex min-h-[340px] flex-col rounded-2xl border p-2 transition', over === day ? 'border-coral border-dashed bg-coral-wash/60' : 'border-transparent bg-white/55')}
            >
              <header className="flex items-baseline justify-between px-1 pb-2 pt-1">
                <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">{weekdayFmt.format(d)}</span>
                <span className={cx('grid size-7 place-items-center rounded-full font-display text-sm font-bold', day === today ? 'bg-coral text-white' : 'text-ink')}>{d.getDate()}</span>
              </header>
              <div className="flex flex-1 flex-col gap-2">
                {posts.map((post: Post) => (
                  <PostCard
                    key={post.id}
                    post={post}
                    selected={post.id === selectedId}
                    onSelect={() => onSelect(post.id)}
                    onDragStart={(e) => {
                      e.dataTransfer.setData('text/plain', post.id);
                      e.dataTransfer.effectAllowed = 'move';
                    }}
                  />
                ))}
                {posts.length === 0 && <p className="mt-6 text-center text-xs text-muted">{tr('Rest day — drop a post here')}</p>}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}

export function CalendarSkeleton({ perDay }: { perDay: number }) {
  return (
    <div className="thin-scroll overflow-x-auto pb-2" aria-busy="true" aria-label={tr('Generating plan')}>
      <div className="grid min-w-[980px] grid-cols-7 gap-2">
        {Array.from({ length: 7 }, (_, i) => (
          <div key={i} className="min-h-[340px] rounded-2xl bg-white/55 p-2">
            <div className="skeleton mx-1 mb-3 mt-1 h-4 w-10 rounded" />
            {Array.from({ length: perDay }, (_, j) => (
              <div key={j} className="skeleton mb-2 h-36 rounded-xl" style={{ animationDelay: `${(i + j) * 80}ms` }} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
