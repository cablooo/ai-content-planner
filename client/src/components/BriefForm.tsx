import { LoaderCircle, Sparkles } from 'lucide-react';
import { useId, type ReactNode } from 'react';
import { PLATFORM_INFO } from '@shared/platforms';
import { GOALS, PLATFORMS, TONES, type Brief, type Goal, type Language, type Tone } from '@shared/types';
import { cx } from '../lib/cx';
import { SAMPLES } from '../lib/samples';
import { PlatformMark } from './PlatformMark';

const TONE_LABELS: Record<Tone, string> = { friendly: 'Friendly', professional: 'Professional', playful: 'Playful', luxury: 'Luxury' };
const GOAL_LABELS: Record<Goal, { label: string; hint: string }> = {
  awareness: { label: 'Awareness', hint: 'Get discovered' },
  engagement: { label: 'Engagement', hint: 'Start conversations' },
  sales: { label: 'Sales', hint: 'Drive orders' },
  launch: { label: 'Launch', hint: 'Announce something new' },
};
const LANGUAGES: { value: Language; label: string }[] = [
  { value: 'en', label: 'English' },
  { value: 'ar', label: 'عربي' },
  { value: 'both', label: 'Both' },
];

const input =
  'w-full rounded-lg border border-ink-3 bg-ink-2 px-3 py-2 text-sm text-white placeholder:text-white/35 transition focus:border-coral focus:outline-none';

function Field({ label, hint, children, htmlFor }: { label: string; hint?: string; children: ReactNode; htmlFor?: string }) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={htmlFor} className="text-xs font-semibold tracking-wide text-white/80">
          {label}
        </label>
        {hint && <span className="text-[11px] text-white/40">{hint}</span>}
      </div>
      {children}
    </div>
  );
}

function Segmented<T extends string | number>({ value, options, onChange, label }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex rounded-lg border border-ink-3 bg-ink-2 p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cx('flex-1 rounded-md px-2 py-1.5 text-xs font-semibold transition', value === o.value ? 'bg-white text-ink' : 'text-white/60 hover:text-white')}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function BriefForm({ brief, onChange, onSubmit, busy }: { brief: Brief; onChange: (b: Brief) => void; onSubmit: () => void; busy: boolean }) {
  const id = useId();
  const set = <K extends keyof Brief>(key: K, value: Brief[K]) => onChange({ ...brief, [key]: value });
  const togglePlatform = (p: Brief['platforms'][number]) =>
    set('platforms', brief.platforms.includes(p) ? brief.platforms.filter((x) => x !== p) : PLATFORMS.filter((x) => x === p || brief.platforms.includes(x)));
  const valid = brief.businessName.trim() && brief.description.trim().length >= 10 && brief.platforms.length > 0 && brief.weekStart;

  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        if (valid && !busy) onSubmit();
      }}
    >
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/40">Try a sample</p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {SAMPLES.map((s) => (
            <button
              key={s.label}
              type="button"
              onClick={() => onChange({ ...s.brief, weekStart: brief.weekStart })}
              className={cx(
                'rounded-full border px-3 py-1 text-xs font-medium transition',
                brief.businessName === s.brief.businessName ? 'border-coral bg-coral/15 text-white' : 'border-ink-3 text-white/70 hover:border-white/40 hover:text-white',
              )}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <Field label="Business name" htmlFor={`${id}-name`}>
        <input id={`${id}-name`} className={input} value={brief.businessName} maxLength={80} onChange={(e) => set('businessName', e.target.value)} placeholder="e.g. Bayt Al Qahwa" />
      </Field>

      <Field label="What do you sell?" hint={`${brief.description.length}/600`} htmlFor={`${id}-desc`}>
        <textarea
          id={`${id}-desc`}
          dir="auto"
          rows={3}
          maxLength={600}
          className={cx(input, 'resize-none leading-relaxed')}
          value={brief.description}
          onChange={(e) => set('description', e.target.value)}
          placeholder="One or two sentences, e.g. “Specialty coffee roastery selling single-origin beans and brewing gear”"
        />
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Audience" htmlFor={`${id}-aud`}>
          <input id={`${id}-aud`} className={input} value={brief.audience} maxLength={120} onChange={(e) => set('audience', e.target.value)} placeholder="Who buys?" />
        </Field>
        <Field label="City" htmlFor={`${id}-loc`}>
          <input id={`${id}-loc`} className={input} value={brief.location} maxLength={60} onChange={(e) => set('location', e.target.value)} placeholder="Riyadh" />
        </Field>
      </div>

      <Field label="Goal this week">
        <div role="radiogroup" aria-label="Goal" className="grid grid-cols-2 gap-1.5">
          {GOALS.map((g) => (
            <button
              key={g}
              type="button"
              role="radio"
              aria-checked={brief.goal === g}
              onClick={() => set('goal', g)}
              className={cx('rounded-lg border px-3 py-2 text-left transition', brief.goal === g ? 'border-coral bg-coral/15' : 'border-ink-3 hover:border-white/30')}
            >
              <span className="block text-sm font-semibold text-white">{GOAL_LABELS[g].label}</span>
              <span className="block text-[11px] text-white/45">{GOAL_LABELS[g].hint}</span>
            </button>
          ))}
        </div>
      </Field>

      <Field label="Campaign or offer" hint="optional" htmlFor={`${id}-occ`}>
        <input id={`${id}-occ`} dir="auto" className={input} value={brief.occasion} maxLength={120} onChange={(e) => set('occasion', e.target.value)} placeholder="e.g. Weekend offer: 20% off" />
      </Field>

      <Field label="Platforms" hint={`${brief.platforms.length} selected`}>
        <div className="flex flex-wrap gap-1.5">
          {PLATFORMS.map((p) => {
            const on = brief.platforms.includes(p);
            return (
              <button
                key={p}
                type="button"
                aria-pressed={on}
                onClick={() => togglePlatform(p)}
                className={cx('flex items-center gap-1.5 rounded-full border py-1 pl-1 pr-3 text-xs font-medium transition', on ? 'border-white/70 bg-white text-ink' : 'border-ink-3 text-white/55 hover:text-white')}
              >
                <PlatformMark platform={p} size="sm" className={cx(!on && 'opacity-50 grayscale')} />
                {PLATFORM_INFO[p].label}
              </button>
            );
          })}
        </div>
      </Field>

      <Field label="Tone">
        <Segmented label="Tone" value={brief.tone} onChange={(v) => set('tone', v)} options={TONES.map((t) => ({ value: t, label: TONE_LABELS[t] }))} />
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Language">
          <Segmented label="Language" value={brief.language} onChange={(v) => set('language', v)} options={LANGUAGES} />
        </Field>
        <Field label="Posts / day">
          <Segmented
            label="Posts per day"
            value={brief.postsPerDay}
            onChange={(v) => set('postsPerDay', v)}
            options={[
              { value: 1 as const, label: '1' },
              { value: 2 as const, label: '2' },
            ]}
          />
        </Field>
      </div>

      <Field label="Week starting" htmlFor={`${id}-week`}>
        <input id={`${id}-week`} type="date" className={cx(input, '[color-scheme:dark]')} value={brief.weekStart} onChange={(e) => e.target.value && set('weekStart', e.target.value)} />
      </Field>

      <button
        type="submit"
        disabled={!valid || busy}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-coral px-4 py-3 font-display text-[15px] font-bold text-white shadow-[0_8px_24px_-8px] shadow-coral/60 transition hover:bg-coral-deep disabled:cursor-not-allowed disabled:opacity-40"
      >
        {busy ? <LoaderCircle className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
        {busy ? 'Writing your week…' : 'Generate week'}
      </button>
    </form>
  );
}
