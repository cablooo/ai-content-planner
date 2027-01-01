import { Check, Copy, LoaderCircle, RefreshCw, Trash2, Undo2, X } from 'lucide-react';
import { useEffect, useId, useState, type ReactNode } from 'react';
import { weekDates, weekday } from '@shared/dates';
import { PILLAR_LABELS, PLATFORM_INFO, publishedText } from '@shared/platforms';
import { PILLARS, type Plan, type Post } from '@shared/types';
import { cx } from '../lib/cx';
import { clock, shortDate } from '../lib/format';
import { dateLocale, tr } from '../lib/i18n';
import { CharMeter } from './PostCard';
import { CaptionText } from './PostList';
import { PlatformMark } from './PlatformMark';

const field = 'w-full rounded-lg border border-line bg-white px-3 py-2 text-sm transition focus:border-coral focus:outline-none';

function Label({ children, htmlFor, aside }: { children: ReactNode; htmlFor?: string; aside?: ReactNode }) {
  return (
    <div className="mb-1 flex items-baseline justify-between">
      <label htmlFor={htmlFor} className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
        {children}
      </label>
      {aside}
    </div>
  );
}

const parseTags = (text: string) => text.split(/[\s,]+/).map((t) => t.replace(/^#+/, '')).filter(Boolean);

interface Props {
  plan: Plan;
  post: Post;
  aiMode: boolean;
  rewriting: boolean;
  canUndo: boolean;
  onChange: (post: Post) => void;
  onRewrite: (instruction: string) => void;
  onUndo: () => void;
  onDelete: () => void;
  onClose: () => void;
}

export function PostDrawer({ plan, post, aiMode, rewriting, canUndo, onChange, onRewrite, onUndo, onDelete, onClose }: Props) {
  const id = useId();
  const [instruction, setInstruction] = useState('');
  const [copied, setCopied] = useState(false);
  const info = PLATFORM_INFO[post.platform];
  const set = <K extends keyof Post>(key: K, value: Post[K]) => onChange({ ...post, [key]: value });
  const formats = info.formats.includes(post.format) ? info.formats : [post.format, ...info.formats];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  async function copy() {
    await navigator.clipboard.writeText(publishedText(post));
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <>
      <div className="fixed inset-0 z-30 bg-ink/30 backdrop-blur-[1px] xl:hidden" onClick={onClose} aria-hidden />
      <aside
        aria-label={tr('Edit post')}
        className="thin-scroll fixed inset-y-0 end-0 z-40 flex w-full max-w-[440px] animate-drawer flex-col overflow-y-auto border-s border-line bg-canvas shadow-2xl"
      >
        <header className="sticky top-0 z-10 flex items-center gap-3 border-b border-line bg-canvas/95 px-5 py-4 backdrop-blur">
          <PlatformMark platform={post.platform} />
          <div className="min-w-0">
            <p className="font-display text-lg font-bold leading-tight">{tr('{platform} post', { platform: tr(info.label) })}</p>
            <p className="text-xs text-muted">
              {weekday(post.date, dateLocale())} · {shortDate(post.date)}
            </p>
          </div>
          <button type="button" onClick={onClose} className="ms-auto rounded-lg p-2 text-muted transition hover:bg-white hover:text-ink" aria-label={tr('Close editor')}>
            <X className="size-5" />
          </button>
        </header>

        <div className="space-y-5 px-5 py-5">
          {/* Rewrite */}
          <div className="rounded-2xl bg-ink p-4 text-white">
            <p className="font-display text-sm font-bold">{tr('Not quite right?')}</p>
            {aiMode ? (
              <input
                className="mt-2 w-full rounded-lg border border-ink-3 bg-ink-2 px-3 py-2 text-sm text-white placeholder:text-white/35 focus:border-coral focus:outline-none"
                placeholder={tr('Optional: “shorter”, “add a question”, “mention delivery”…')}
                value={instruction}
                maxLength={300}
                onChange={(e) => setInstruction(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && !rewriting && onRewrite(instruction)}
              />
            ) : (
              <p className="mt-1 text-xs leading-relaxed text-white/55">{tr('Get a different wording for this post.')}</p>
            )}
            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                disabled={rewriting}
                onClick={() => onRewrite(instruction)}
                className="flex items-center gap-2 rounded-lg bg-coral px-3 py-2 text-sm font-semibold transition hover:bg-coral-deep disabled:opacity-50"
              >
                {rewriting ? <LoaderCircle className="size-4 animate-spin" /> : <RefreshCw className="size-4" />}
                {rewriting ? tr('Rewriting…') : tr('Regenerate')}
              </button>
              {canUndo && (
                <button type="button" onClick={onUndo} className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm text-white/70 transition hover:bg-ink-2 hover:text-white">
                  <Undo2 className="size-4" /> {tr('Undo')}
                </button>
              )}
            </div>
          </div>

          {/* Schedule */}
          <div className="grid grid-cols-[1fr_auto] gap-3">
            <div>
              <Label htmlFor={`${id}-day`}>{tr('Day')}</Label>
              <select id={`${id}-day`} className={field} value={post.date} onChange={(e) => set('date', e.target.value)}>
                {weekDates(plan.brief.weekStart).map((d) => (
                  <option key={d} value={d}>
                    {weekday(d, dateLocale())} {shortDate(d)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label htmlFor={`${id}-time`}>{tr('Time')}</Label>
              <input id={`${id}-time`} type="time" className={field} value={post.time} onChange={(e) => e.target.value && set('time', e.target.value)} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor={`${id}-format`}>{tr('Format')}</Label>
              <select id={`${id}-format`} className={field} value={post.format} onChange={(e) => set('format', e.target.value)}>
                {formats.map((f) => (
                  <option key={f} value={f}>
                    {tr(f)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label htmlFor={`${id}-pillar`}>{tr('Content pillar')}</Label>
              <select id={`${id}-pillar`} className={field} value={post.pillar} onChange={(e) => set('pillar', e.target.value as Post['pillar'])}>
                {PILLARS.map((p) => (
                  <option key={p} value={p}>
                    {tr(PILLAR_LABELS[p])}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <Label htmlFor={`${id}-hook`}>{tr('Hook')}</Label>
            <input id={`${id}-hook`} dir="auto" className={cx(field, 'font-semibold')} value={post.hook} maxLength={300} onChange={(e) => set('hook', e.target.value)} />
          </div>

          <div>
            <Label htmlFor={`${id}-caption`}>{tr('Caption')}</Label>
            <textarea id={`${id}-caption`} dir="auto" rows={9} className={cx(field, 'resize-y leading-relaxed')} value={post.caption} onChange={(e) => set('caption', e.target.value)} />
          </div>

          <div>
            <Label htmlFor={`${id}-tags`} aside={<span className={cx('text-[11px]', post.hashtags.length > info.maxHashtags ? 'font-semibold text-warn' : 'text-muted')}>{tr('{n} recommended', { n: `${post.hashtags.length}/${info.maxHashtags}` })}</span>}>
              {tr('Hashtags')}
            </Label>
            {/* Committed on blur so typing spaces isn't fought by re-formatting */}
            <input
              key={`${post.id}:${post.hashtags.join(' ')}`}
              id={`${id}-tags`}
              dir="auto"
              className={field}
              defaultValue={post.hashtags.map((h) => `#${h}`).join(' ')}
              onBlur={(e) => set('hashtags', [...new Set(parseTags(e.target.value))])}
            />
          </div>

          <div className="rounded-xl border border-line bg-white px-3 py-2.5">
            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">{tr('Length on {platform}', { platform: tr(info.label) })}</p>
            <CharMeter post={post} />
          </div>

          <div className="grid gap-3">
            <div>
              <Label htmlFor={`${id}-cta`}>{tr('Call to action')}</Label>
              <input id={`${id}-cta`} dir="auto" className={field} value={post.cta} maxLength={300} onChange={(e) => set('cta', e.target.value)} />
            </div>
            <div>
              <Label htmlFor={`${id}-visual`}>{tr('Visual brief')}</Label>
              <textarea id={`${id}-visual`} dir="auto" rows={2} className={cx(field, 'resize-y')} value={post.visual} onChange={(e) => set('visual', e.target.value)} />
            </div>
          </div>

          {/* Preview */}
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">{tr('Preview')}</p>
            <div className="rounded-2xl border border-line bg-white p-4">
              <div className="flex items-center gap-2.5">
                <span className="grid size-9 place-items-center rounded-full bg-ink font-display text-sm font-bold text-white">{plan.brief.businessName.trim().charAt(0).toUpperCase() || 'P'}</span>
                <div className="leading-tight">
                  <p className="text-sm font-semibold">{plan.brief.businessName}</p>
                  <p className="text-xs text-muted">
                    {tr(post.format)} · {clock(post.time)}
                  </p>
                </div>
              </div>
              <div className="mt-3 space-y-2 text-sm leading-relaxed">
                <CaptionText caption={post.caption} />
                {post.hashtags.length > 0 && <p className="font-medium text-[#3b5bdb]">{post.hashtags.map((h) => `#${h}`).join(' ')}</p>}
              </div>
              <div className="mt-3 grid h-28 place-items-center rounded-xl bg-[repeating-linear-gradient(135deg,#f3f1f8_0_10px,#ebe8f3_10px_20px)] px-6 text-center text-xs text-ink-soft" dir="auto">
                {post.visual}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 border-t border-line pt-4">
            <button type="button" onClick={copy} className="flex items-center gap-2 rounded-lg bg-ink px-3 py-2 text-sm font-semibold text-white transition hover:bg-ink-2">
              {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
              {copied ? tr('Copied') : tr('Copy post')}
            </button>
            <button type="button" onClick={onDelete} className="ms-auto flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-warn transition hover:bg-coral-wash">
              <Trash2 className="size-4" /> {tr('Remove')}
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
