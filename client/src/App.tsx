import { CalendarRange, Cpu, Languages, LayoutList, Sparkles, TriangleAlert } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { nextSunday } from '@shared/dates';
import { byDateTime } from '@shared/generator';
import type { Brief, Plan, Post } from '@shared/types';
import { api, type Health } from './api';
import { BriefForm } from './components/BriefForm';
import { HistoryMenu } from './components/HistoryMenu';
import { ExportBar, PlanSummary } from './components/PlanSummary';
import { PostDrawer } from './components/PostDrawer';
import { PostList } from './components/PostList';
import { CalendarSkeleton, WeekCalendar } from './components/WeekCalendar';
import { cx } from './lib/cx';
import { weekRange } from './lib/format';
import { loadPlans, upsertPlan } from './lib/history';
import { getLang, setLang, tr, useLang } from './lib/i18n';
import { samplesFor, translatedSample } from './lib/samples';

type View = 'calendar' | 'list';

const initialPlans = loadPlans();
const firstSample = (): Brief => ({ ...samplesFor(getLang())[0].brief, weekStart: nextSunday() });

export default function App() {
  const lang = useLang();
  const [health, setHealth] = useState<Health | null>(null);
  const [plans, setPlans] = useState<Plan[]>(initialPlans);
  const [currentId, setCurrentId] = useState<string | null>(initialPlans[0]?.id ?? null);
  const [brief, setBrief] = useState<Brief>(() => initialPlans[0]?.brief ?? firstSample());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [rewriting, setRewriting] = useState(false);
  const [view, setView] = useState<View>(() => (window.matchMedia('(max-width: 767px)').matches ? 'list' : 'calendar'));
  const variants = useRef(new Map<string, number>());
  const [undo, setUndo] = useState<{ planId: string; post: Post } | null>(null);
  const autoStarted = useRef(false);

  const plan = plans.find((p) => p.id === currentId) ?? null;
  const selected = plan?.posts.find((p) => p.id === selectedId) ?? null;

  const generate = useCallback(async (b: Brief) => {
    setBusy(true);
    setError(null);
    setSelectedId(null);
    try {
      const next = await api.plan(b);
      setPlans((ps) => upsertPlan(ps, next));
      setCurrentId(next.id);
      variants.current.clear();
      setUndo(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    api
      .health()
      .then((h) => {
        setHealth(h);
        // First visit with the free template engine: show a filled-in week straight away.
        if (h.mode === 'template' && initialPlans.length === 0 && !autoStarted.current) {
          autoStarted.current = true;
          void generate(firstSample());
        }
      })
      .catch((err: Error) => setError(err.message));
  }, [generate]);

  function updatePlan(mutate: (p: Plan) => Plan) {
    if (!plan) return;
    setPlans((ps) => upsertPlan(ps, mutate(plan)));
  }
  const updatePost = (post: Post) => updatePlan((p) => ({ ...p, posts: p.posts.map((x) => (x.id === post.id ? post : x)).sort(byDateTime) }));

  async function rewrite(instruction: string) {
    if (!plan || !selected) return;
    const variant = (variants.current.get(selected.id) ?? 0) + 1;
    variants.current.set(selected.id, variant);
    setRewriting(true);
    setError(null);
    try {
      const { post } = await api.rewrite(plan.brief, selected, variant, instruction);
      setUndo({ planId: plan.id, post: selected });
      updatePost(post);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setRewriting(false);
    }
  }

  function openPlan(p: Plan) {
    setCurrentId(p.id);
    setSelectedId(null);
    setUndo(null);
    setBrief(p.brief);
  }

  /** Switches the interface. An untouched sample is shown in the new language too; the person's own plans stay as they are. */
  function switchLang() {
    const to = lang === 'ar' ? 'en' : 'ar';
    setLang(to);
    const sample = busy ? null : translatedSample(brief, to);
    if (!sample) return;
    const saved = plans.find((p) => p.brief.businessName === sample.businessName && p.brief.weekStart === sample.weekStart);
    if (saved) return openPlan(saved);
    setBrief(sample);
    if (health?.mode === 'template') void generate(sample);
  }

  const closeDrawer = useCallback(() => setSelectedId(null), []);

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[380px_1fr]">
      {/* Brief sidebar */}
      <aside className="dark-scroll bg-ink text-white lg:sticky lg:top-0 lg:h-dvh lg:overflow-y-auto">
        <div className="px-6 pb-8 pt-6">
          <div className="flex items-center gap-2.5">
            <svg viewBox="0 0 32 32" className="size-8" aria-hidden>
              <rect x="5" y="6" width="22" height="21" rx="4" fill="none" stroke="#fff" strokeWidth="2.2" />
              <path d="M5 12.5h22" stroke="#fff" strokeWidth="2.2" />
              <circle cx="20.5" cy="20" r="3.4" fill="#ff5a47" />
            </svg>
            <span className="font-display text-2xl font-extrabold tracking-tight">Postwise</span>
            <button
              type="button"
              lang={lang === 'ar' ? 'en' : 'ar'}
              onClick={switchLang}
              className="ms-auto flex items-center gap-1.5 rounded-lg border border-ink-3 px-2.5 py-1.5 text-xs font-semibold text-white/80 transition hover:border-white/40 hover:text-white"
            >
              <Languages className="size-3.5" /> {lang === 'ar' ? 'English' : 'العربية'}
            </button>
          </div>
          <h1 className="mt-6 font-display text-[28px] font-bold leading-[1.1] tracking-tight">
            {tr('A week of posts,')}
            <br />
            <span className="text-coral">{tr('from one paragraph.')}</span>
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-white/55">{tr('Describe the business, pick a goal and platforms, and get a balanced 7-day plan you can edit, reschedule and export.')}</p>
          <div className="mt-7">
            <BriefForm brief={brief} onChange={setBrief} onSubmit={() => generate(brief)} busy={busy} />
          </div>
          <p className="mt-6 flex items-center gap-2 text-xs text-white/40">
            <Cpu className="size-3.5" />
            {health?.mode === 'claude' ? tr('Writing with {model}', { model: health.model ?? 'Claude' }) : tr(__DEMO__ ? 'No sign-up. Your plans stay in this browser.' : 'Ready-made templates')}
          </p>
        </div>
      </aside>

      {/* Plan */}
      <main className={cx('min-w-0 px-4 py-6 sm:px-8 lg:py-8', selected && 'xl:pe-[460px]')}>
        {__DEMO__ && (
          <div className="mb-5 rounded-xl border border-lilac-deep/20 bg-lilac px-4 py-2.5 text-sm text-ink-soft">
            <strong className="text-ink">{tr('Live demo:')}</strong> {tr('pick a sample or describe your own business. The posts here come from ready-made templates; the full version is built to write them with AI.')}
          </div>
        )}
        {error && (
          <div role="alert" className="mb-5 flex items-start gap-2 rounded-xl border border-coral/30 bg-coral-wash px-4 py-3 text-sm text-coral-deep">
            <TriangleAlert className="mt-0.5 size-4 shrink-0" /> {error}
          </div>
        )}

        {plan ? (
          <div className="space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">
                  {tr('Week of {range}', { range: weekRange(plan.brief.weekStart) })}
                  {!__DEMO__ && (
                    <span className={cx('rounded-full px-2 py-0.5 normal-case tracking-normal', plan.engine === 'claude' ? 'bg-coral-wash text-coral-deep' : 'bg-lilac text-lilac-deep')}>
                      {plan.engine === 'claude' ? tr('Written by Claude') : tr('Ready-made templates')}
                    </span>
                  )}
                </p>
                <h2 dir="auto" className="mt-1 text-start font-display text-3xl font-bold tracking-tight sm:text-4xl">{plan.brief.businessName}</h2>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <HistoryMenu
                  plans={plans}
                  currentId={currentId}
                  onOpen={(id) => openPlan(plans.find((p) => p.id === id)!)}
                />
                <div role="tablist" aria-label={tr('View')} className="flex rounded-lg border border-line bg-card p-0.5">
                  {(
                    [
                      ['calendar', 'Calendar', CalendarRange],
                      ['list', 'Review', LayoutList],
                    ] as const
                  ).map(([v, label, Icon]) => (
                    <button
                      key={v}
                      role="tab"
                      aria-selected={view === v}
                      onClick={() => setView(v)}
                      className={cx('flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition', view === v ? 'bg-ink text-white' : 'text-ink-soft hover:text-ink')}
                    >
                      <Icon className="size-4" /> {tr(label)}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <PlanSummary plan={plan} />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-muted">{tr(view === 'calendar' ? 'Click a post to edit it, or drag it to another day.' : 'Every post in full, ready to proofread.')}</p>
              <ExportBar plan={plan} />
            </div>

            {busy ? (
              <CalendarSkeleton perDay={brief.postsPerDay} />
            ) : view === 'calendar' ? (
              <WeekCalendar plan={plan} selectedId={selectedId} onSelect={setSelectedId} onMove={(id, date) => updatePlan((p) => ({ ...p, posts: p.posts.map((x) => (x.id === id ? { ...x, date } : x)).sort(byDateTime) }))} />
            ) : (
              <PostList plan={plan} selectedId={selectedId} onSelect={setSelectedId} />
            )}
          </div>
        ) : busy ? (
          <div className="space-y-5">
            <div className="skeleton h-10 w-72 rounded-lg" />
            <CalendarSkeleton perDay={brief.postsPerDay} />
          </div>
        ) : (
          <div className="dot-grid grid min-h-[70dvh] place-items-center rounded-3xl border border-dashed border-line">
            <div className="max-w-sm text-center">
              <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-coral-wash text-coral">
                <Sparkles className="size-6" />
              </span>
              <h2 className="mt-4 font-display text-2xl font-bold">{tr('Your week will appear here')}</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">{tr('Fill in the brief and press Generate. You’ll get a calendar of posts with hooks, captions, hashtags and visual ideas for each platform.')}</p>
            </div>
          </div>
        )}
      </main>

      {plan && selected && (
        <PostDrawer
          key={selected.id}
          plan={plan}
          post={selected}
          aiMode={health?.mode === 'claude'}
          rewriting={rewriting}
          canUndo={undo?.planId === plan.id && undo.post.id === selected.id}
          onChange={updatePost}
          onRewrite={rewrite}
          onUndo={() => {
            if (undo) updatePost(undo.post);
            setUndo(null);
          }}
          onDelete={() => {
            updatePlan((p) => ({ ...p, posts: p.posts.filter((x) => x.id !== selected.id) }));
            setSelectedId(null);
          }}
          onClose={closeDrawer}
        />
      )}
    </div>
  );
}
