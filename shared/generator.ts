/**
 * Template-based plan generator — the no-API-key engine (and the LLM fallback).
 * Deterministic: the same brief always produces the same plan; `variant` lets a single
 * post be regenerated with different wording.
 */
import { weekDates } from './dates';
import { fitToPlatform, PLATFORM_INFO } from './platforms';
import type { Brief, Goal, Pillar, Platform, Post, Tone } from './types';

const SCHEDULES: Record<Goal, Pillar[]> = {
  awareness: ['education', 'behind_the_scenes', 'product', 'community', 'social_proof', 'education', 'product'],
  engagement: ['community', 'education', 'behind_the_scenes', 'community', 'product', 'social_proof', 'community'],
  sales: ['product', 'social_proof', 'promotion', 'education', 'product', 'promotion', 'promotion'],
  launch: ['behind_the_scenes', 'education', 'product', 'promotion', 'social_proof', 'community', 'promotion'],
};

const STOP = new Set(
  'a an the and or for of in on at to with from by our we us is are be this that your you it its shop store business company brand based selling sells sell offering offers serving serves making makes'.split(' '),
);
const ADJECTIVES = new Set(
  'boutique studio specialty fresh single origin single-origin premium handmade hand-made local organic artisan artisanal quality modern traditional luxury small independent family homemade custom beautiful affordable unique new best'.split(' '),
);

function keywords(text: string): string[] {
  const words = text
    .toLowerCase()
    .replace(/[^a-z؀-ۿ\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 3 && !STOP.has(w));
  return [...new Set(words)].slice(0, 8);
}

/** "…café selling single-origin beans, brewing gear and fresh pastries" → ["single-origin beans", "brewing gear", "fresh pastries"] */
function productPhrases(description: string): string[] {
  const m = description.match(/\b(?:selling|sells|sell|offering|offers|serving|serves|making|makes|specialising in|specializing in)\s+(.+)$/i);
  if (!m) return [];
  return m[1]
    .split(/,|\band\b|&/i)
    .map((p) => p.trim().replace(/[.!]+$/, ''))
    .filter((p) => p && p.split(/\s+/).length <= 4)
    .slice(0, 3);
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const tagify = (s: string) =>
  s
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .split(/\s+/)
    .map(cap)
    // Arabic has no capitals to mark word breaks, so its hashtags use underscores: #بيت_القهوة
    .join(/\p{Script=Arabic}/u.test(s) ? '_' : '');

function hashString(s: string): number {
  let h = 2166136261;
  for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return h >>> 0;
}

interface Ctx {
  name: string;
  /** What the business is about, e.g. "coffee" */
  kw: string;
  /** Concrete products, e.g. "single-origin beans" / "brewing gear" */
  product: string;
  product2: string;
  audience: string;
  location: string;
  occasion: string;
  /** Arabic-script city name, or a neutral phrase */
  arLocation: string;
  /** The occasion for Arabic copy (the user's own text only when the post is Arabic-only) */
  arOccasion: string;
}

type Template = { hook: string; body: string; cta: string; visual: string };

const EN: Record<Pillar, Template[]> = {
  education: [
    {
      hook: '3 things most people don’t know about {product}',
      body: '{hook} 👇\n\n1. Quality starts long before you see it.\n2. Small details change everything — ask us which ones.\n3. The right choice depends on how you’ll use it.\n\nSave this for later and share it with a friend who’d find it useful.',
      cta: 'Save this post',
      visual: 'Clean carousel: one tip per slide, bold numbers, brand colours.',
    },
    {
      hook: 'How to choose the right {product} — a quick guide',
      body: '{hook}. We get this question every week at {name}, so here’s our honest answer for {audience}: start with what you need, not what’s trending. Then come and try before you decide.',
      cta: 'Ask us anything in the comments',
      visual: 'Side-by-side comparison graphic with short labels.',
    },
  ],
  behind_the_scenes: [
    {
      hook: 'A day at {name} 🎬',
      body: '{hook} — from opening up in the morning to closing time. This is the part you don’t usually see: the people, the care and the little rituals that make it work.',
      cta: 'Follow for more behind the scenes',
      visual: 'Short vertical video: 6–8 quick clips of the team at work, natural light.',
    },
    {
      hook: 'Meet the hands behind your {product}',
      body: '{hook}. Every order is checked by a real person on our team in {location}. Say hi in the comments 👋',
      cta: 'Say hi to the team',
      visual: 'Portrait of a team member mid-task, candid, warm tones.',
    },
  ],
  product: [
    {
      hook: 'Spotlight: our most-loved {product}',
      body: '{hook}. It’s the one {audience} keep coming back for — and once you try it, you’ll see why.',
      cta: 'Tap the link to see it',
      visual: 'Hero product photo on a simple background, one prop for scale.',
    },
    {
      hook: 'New at {name}: {product2}',
      body: '{hook} ✨ Made for {audience} who care about the details. Available now in {location} and online.',
      cta: 'Shop now — link in bio',
      visual: 'Flat-lay of the product with texture close-ups.',
    },
  ],
  promotion: [
    {
      hook: '{occasion}',
      body: '{hook} 🎉 Our thank-you to {audience} in {location}. Limited time — don’t miss it.',
      cta: 'Claim the offer today',
      visual: 'Bold offer graphic with the discount in large type and an end date.',
    },
    {
      hook: 'Reminder: {occasion}',
      body: '{hook} 🛍️ If you’ve been waiting for the right moment to try our {product}, this is it. Visit us in {location} or order online.',
      cta: 'Grab yours',
      visual: 'Lifestyle shot of the product in use, with an offer sticker in the corner.',
    },
    {
      hook: 'Tag a friend: {occasion}',
      body: '{hook} 👯 Good things are better shared. Tag someone in {location} who’d love this.',
      cta: 'Tag a friend below',
      visual: 'Two people enjoying the product together, warm and candid.',
    },
    {
      hook: 'Last chance: {occasion}',
      body: '{hook} ⏳ Ends soon. Treat yourself or someone special with something from {name}.',
      cta: 'Order before it ends',
      visual: 'Countdown-style story frame with product imagery.',
    },
  ],
  community: [
    {
      hook: 'Quick question for you 👀',
      body: '{hook} What’s your go-to pick from {name}? Tell us in the comments — we read every one and our favourite answer gets a little surprise.',
      cta: 'Comment your answer',
      visual: 'Poll or question sticker over a bright product shot.',
    },
    {
      hook: 'This or that?',
      body: '{hook} {product} or {product2}? Vote below and we’ll share the results later this week.',
      cta: 'Vote in the poll',
      visual: 'Split-screen image of the two options.',
    },
  ],
  social_proof: [
    {
      hook: '“Exactly what I was looking for.”',
      body: '{hook} — a happy customer from {location}. Reviews like this are why we do what we do at {name}. Thank you! 🙏',
      cta: 'Read more reviews',
      visual: 'Quote card with a real customer review (swap in your own) in large type.',
    },
    {
      hook: 'You made our week',
      body: '{hook} 💛 We asked {audience} what they love most about {name} — here’s what you said.',
      cta: 'Share your experience',
      visual: 'Collage of customer photos (with permission).',
    },
  ],
};

/** The first wording of each pillar is the default; promotions follow the same order as EN (announce → last chance). */
const AR: Record<Pillar, Template[]> = {
  education: [
    { hook: '3 أشياء لا يعرفها الكثيرون عن {name}', body: '{hook} 👇\nالجودة تبدأ قبل أن تراها، والتفاصيل الصغيرة تصنع الفرق. احفظ المنشور وشاركه مع من يهمه الأمر.', cta: 'احفظ المنشور', visual: 'كاروسيل بسيط: نصيحة في كل شريحة.' },
    { hook: 'كيف تختار الأنسب لك؟', body: '{hook} يصلنا هذا السؤال كثيرًا في {name}، وجوابنا: ابدأ بما تحتاجه فعلًا لا بما هو رائج، ثم جرّب قبل أن تقرر.', cta: 'اسألنا في التعليقات', visual: 'مقارنة بسيطة بين خيارين مع كلمات قصيرة.' },
  ],
  behind_the_scenes: [
    { hook: 'يوم في {name} 🎬', body: '{hook} — من أول الصباح حتى الإغلاق. هذا الجزء الذي لا تراه عادة: الفريق والاهتمام بكل تفصيلة.', cta: 'تابعنا للمزيد', visual: 'فيديو عمودي قصير لفريق العمل.' },
    { hook: 'تعرّف على الفريق خلف طلبك', body: '{hook}. كل طلب يمر على شخص من فريقنا في {arLocation} قبل أن يصلك. سلّم علينا في التعليقات 👋', cta: 'سلّم على الفريق', visual: 'صورة عفوية لأحد أعضاء الفريق أثناء العمل.' },
  ],
  product: [
    { hook: 'الأكثر طلبًا لدينا', body: '{hook} — المنتج الذي يعود إليه عملاؤنا دائمًا. جرّبه وستعرف السبب.', cta: 'اطلب الآن عبر الرابط', visual: 'صورة رئيسية للمنتج بخلفية بسيطة.' },
    { hook: 'جديد {name}', body: '{hook} ✨ لمن يهتم بالتفاصيل. متوفر الآن في {arLocation}.', cta: 'اكتشف الجديد', visual: 'لقطة علوية للمنتج مع تفاصيل قريبة.' },
  ],
  promotion: [
    { hook: '{arOccasion}', body: '{hook} 🎉 شكرًا لعملائنا في {arLocation}. العرض لفترة محدودة!', cta: 'استفد من العرض اليوم', visual: 'تصميم عرض بخط كبير وتاريخ الانتهاء.' },
    { hook: 'تذكير: {arOccasion}', body: '{hook} 🛍️ إذا كنت تنتظر الوقت المناسب، فهذا وقته. ننتظرك في {arLocation}.', cta: 'لا تفوّت الفرصة', visual: 'صورة للمنتج أثناء الاستخدام مع ملصق العرض.' },
    { hook: 'شارك صديقك: {arOccasion}', body: '{hook} 👯 الأشياء الجميلة أحلى مع من نحب. اذكر صديقًا يهمه العرض.', cta: 'اذكر صديقك في التعليقات', visual: 'شخصان يستمتعان بالمنتج معًا.' },
    { hook: 'آخر فرصة: {arOccasion}', body: '{hook} ⏳ ينتهي العرض قريبًا. دلّل نفسك أو من تحب من {name}.', cta: 'اطلب قبل انتهاء العرض', visual: 'تصميم عد تنازلي مع صورة المنتج.' },
  ],
  community: [
    { hook: 'سؤال سريع 👀', body: '{hook} ما هو طلبك المفضل؟ شاركنا في التعليقات وأجمل إجابة لها مفاجأة من {name}.', cta: 'شاركنا رأيك', visual: 'ملصق سؤال فوق صورة منتج.' },
    { hook: 'هذا أو ذاك؟', body: '{hook} صوّت لاختيارك من {name}، وسنشارك النتيجة هذا الأسبوع.', cta: 'صوّت الآن', visual: 'صورة مقسومة بين خيارين.' },
  ],
  social_proof: [
    { hook: '«بالضبط ما كنت أبحث عنه»', body: '{hook} — عميل سعيد من {arLocation}. شكرًا لثقتكم 🙏', cta: 'اقرأ المزيد من التقييمات', visual: 'بطاقة اقتباس لتقييم حقيقي من أحد العملاء.' },
    { hook: 'أسعدتم أسبوعنا', body: '{hook} 💛 سألنا عملاءنا عمّا يحبونه في {name}، وهذه إجاباتكم.', cta: 'شاركنا تجربتك', visual: 'مجموعة صور من العملاء (بعد إذنهم).' },
  ],
};

function fill(text: string, c: Ctx): string {
  return text
    .replaceAll('{name}', c.name)
    .replaceAll('{product2}', c.product2)
    .replaceAll('{product}', c.product)
    .replaceAll('{kw}', c.kw)
    .replaceAll('{audience}', c.audience)
    .replaceAll('{location}', c.location)
    .replaceAll('{occasion}', c.occasion)
    .replaceAll('{arLocation}', c.arLocation)
    .replaceAll('{arOccasion}', c.arOccasion);
}

function formatFor(platform: Platform, pillar: Pillar): string {
  const f = PLATFORM_INFO[platform].formats;
  if (pillar === 'education') return f.find((x) => /carousel|thread/i.test(x)) ?? f[0];
  if (pillar === 'behind_the_scenes') return f.find((x) => /reel|video/i.test(x)) ?? f[0];
  if (pillar === 'community') return f.find((x) => /poll|story/i.test(x)) ?? f[0];
  if (pillar === 'promotion') return f.find((x) => /story|reel|event/i.test(x)) ?? f[0];
  return f.find((x) => /image|post/i.test(x)) ?? f[0];
}

const AR_CITIES: [RegExp, string][] = [
  [/riyadh|الرياض/i, 'الرياض'],
  [/jeddah|jedda|جدة/i, 'جدة'],
  [/dammam|الدمام/i, 'الدمام'],
  [/khobar|الخبر/i, 'الخبر'],
  [/makkah|mecca|مكة/i, 'مكة'],
  [/madinah|medina|المدينة/i, 'المدينة'],
  [/abha|أبها/i, 'أبها'],
  [/taif|الطائف/i, 'الطائف'],
  [/dubai|دبي/i, 'دبي'],
  [/kuwait|الكويت/i, 'الكويت'],
  [/doha|الدوحة/i, 'الدوحة'],
];

export function buildContext(brief: Brief): Ctx {
  const kws = keywords(brief.description).filter((w) => !ADJECTIVES.has(w));
  const products = productPhrases(brief.description);
  const kw = kws[0] ?? 'favourites';
  return {
    name: brief.businessName.trim(),
    kw,
    product: products[0] ?? kw,
    product2: products[1] ?? kws[1] ?? 'new arrivals',
    audience: brief.audience.trim() || 'our customers',
    location: brief.location.trim() || 'town',
    occasion: brief.occasion.trim() || 'This week only: a special treat for our followers',
    arLocation: AR_CITIES.find(([re]) => re.test(brief.location))?.[1] ?? 'مدينتنا',
    arOccasion:
      brief.language === 'ar' && brief.occasion.trim()
        ? brief.occasion.trim()
        : brief.occasion.trim()
          ? 'عرض خاص لمتابعينا — التفاصيل أعلاه'
          : 'عرض خاص لمتابعينا هذا الأسبوع',
  };
}

export function hashtagsFor(brief: Brief, pillar: Pillar): string[] {
  const kws = keywords(brief.description)
    .filter((w) => !ADJECTIVES.has(w))
    .slice(0, 3)
    .map(tagify);
  const tags = [tagify(brief.businessName), ...kws];
  if (brief.location) tags.push(tagify(brief.location));
  if (brief.language !== 'en' && /riyadh/i.test(brief.location)) tags.push('الرياض');
  if (brief.language !== 'en' && /jeddah/i.test(brief.location)) tags.push('جدة');
  const enTag: Record<Pillar, string> = {
    education: 'Tips',
    behind_the_scenes: 'BehindTheScenes',
    product: 'NewIn',
    promotion: 'Offer',
    community: 'Community',
    social_proof: 'HappyCustomers',
  };
  const arTag: Record<Pillar, string> = {
    education: 'نصائح',
    behind_the_scenes: 'خلف_الكواليس',
    product: 'جديدنا',
    promotion: 'عروض',
    community: 'شاركنا',
    social_proof: 'آراء_العملاء',
  };
  const pillarTag = brief.language === 'ar' ? arTag : enTag;
  tags.push(pillarTag[pillar]);
  return tags.filter(Boolean);
}

const EMOJI = /\s?[\p{Extended_Pictographic}\u{FE0F}\u{200D}]+/gu;
const HAS_EMOJI = /\p{Extended_Pictographic}/u;
const PLAYFUL = ['✨', '🔥', '🙌', '💫', '😍', '🎯', '🥳'];

/** Tone is a light pass over the template text, so every template works in every tone. */
function toned(text: string, tone: Tone, seed: number, isHook = false): string {
  if (tone === 'professional' || tone === 'luxury') {
    // "…20% off 🎉 Our thank-you" → "…20% off. Our thank-you": an emoji that ended a sentence becomes a full stop.
    const calm = text
      .replace(/([\p{L}\p{N}%)»”])\s*[\p{Extended_Pictographic}\u{FE0F}\u{200D}]+\s+(?=\p{Lu}|\p{Script=Arabic})/gu, '$1. ')
      .replace(EMOJI, '')
      .replace(/!/g, '.');
    return tone === 'luxury' ? calm.replace('Limited time — don’t miss it.', 'Reserved for a limited time.') : calm;
  }
  if (tone === 'playful' && isHook && !HAS_EMOJI.test(text)) return `${text} ${PLAYFUL[seed % PLAYFUL.length]}`;
  return text;
}

/** Which promotion template fits this slot: 0 = first (announce), 3 = last (last chance), 1–2 alternate in between. */
function promoStage(brief: Brief, dayIndex: number, slot: number): number {
  const pillars = SCHEDULES[brief.goal];
  let before = 0;
  let total = 0;
  for (let d = 0; d < 7; d++) {
    for (let s = 0; s < brief.postsPerDay; s++) {
      if (pillars[(d + s * 3) % pillars.length] !== 'promotion') continue;
      total++;
      if (d < dayIndex || (d === dayIndex && s < slot)) before++;
    }
  }
  if (before === 0) return 0;
  return before >= total - 1 ? 3 : 1 + ((before - 1) % 2);
}

/** One post for a given slot. `variant` > 0 picks alternative wording (used by "regenerate"). */
export function templatePost(brief: Brief, date: string, slot: number, dayIndex: number, platform: Platform, variant = 0, keepPillar?: Pillar): Post {
  const pillars = SCHEDULES[brief.goal];
  const index = (dayIndex + slot * 3) % pillars.length;
  let pillar = keepPillar ?? pillars[index];
  if (pillar === 'promotion' && !brief.occasion.trim() && brief.goal !== 'sales') pillar = 'product';
  const ctx = buildContext(brief);
  // Alternate wording each time a pillar repeats during the week; the hash keeps different businesses varied.
  const occurrence = pillar === 'promotion' ? promoStage(brief, dayIndex, slot) : pillars.slice(0, index).filter((p) => p === pillar).length + slot;
  const options = EN[pillar];
  // Promotions run in order (announce → reminder → last chance); other pillars start at a per-business offset.
  const offset = pillar === 'promotion' ? 0 : hashString(brief.businessName);
  const t = options[(offset + occurrence + variant) % options.length];
  const seed = hashString(brief.businessName) + dayIndex + slot;
  // `lead` is the hook as it reads inside sentences; `hook` may carry a playful emoji.
  const lead = toned(fill(t.hook, ctx), brief.tone, seed);
  const hook = toned(lead, brief.tone, seed, true);

  // Tone the caption after the hook is substituted, so emoji between hook and body become punctuation.
  const enCaption = toned(fill(t.body, ctx).replaceAll('{hook}', fill(t.hook, ctx)), brief.tone, seed);
  const enCta = fill(t.cta, ctx);
  const ar = AR[pillar][(occurrence + variant) % AR[pillar].length];
  const arHook = toned(fill(ar.hook, ctx), brief.tone, seed);
  const arCaption = toned(fill(ar.body, ctx).replaceAll('{hook}', fill(ar.hook, ctx)), brief.tone, seed);
  const arCta = fill(ar.cta, ctx);

  let caption = brief.language === 'ar' ? arCaption : brief.language === 'both' ? `${enCaption}\n\n—\n\n${arCaption}` : enCaption;
  let cta = brief.language === 'ar' ? arCta : brief.language === 'both' ? `${enCta} · ${arCta}` : enCta;
  // X is short-form: one language, hook + call to action.
  if (platform === 'x') {
    caption = brief.language === 'ar' ? `${arHook} — ${arCta}` : `${lead}. ${enCta} →`;
    cta = brief.language === 'ar' ? arCta : enCta;
  }

  const times = PLATFORM_INFO[platform].bestTimes;
  return fitToPlatform({
    id: `${date}-${slot}`,
    date,
    time: times[slot % times.length],
    platform,
    format: formatFor(platform, pillar),
    pillar,
    hook: brief.language === 'ar' ? arHook : hook,
    caption,
    hashtags: hashtagsFor(brief, pillar),
    cta,
    visual: brief.language === 'ar' ? ar.visual : fill(t.visual, ctx),
  });
}

export function templatePlan(brief: Brief): Post[] {
  const dates = weekDates(brief.weekStart);
  const posts: Post[] = [];
  let n = 0;
  dates.forEach((date, dayIndex) => {
    for (let slot = 0; slot < brief.postsPerDay; slot++) {
      const platform = brief.platforms[n++ % brief.platforms.length];
      posts.push(templatePost(brief, date, slot, dayIndex, platform));
    }
  });
  return posts;
}

/** Fresh wording for an existing post: same day, platform, time and pillar. */
export function rewritePost(brief: Brief, post: Post, variant: number): Post {
  const dayIndex = Math.max(0, weekDates(brief.weekStart).indexOf(post.date));
  const slot = Number(post.id.split('-').pop()) || 0;
  const next = templatePost(brief, post.date, slot, dayIndex, post.platform, variant, post.pillar);
  return { ...next, id: post.id, time: post.time };
}

/** Plans are sorted by date, then time. */
export const byDateTime = (a: Post, b: Post) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time);

export const SAMPLE_BRIEF: Omit<Brief, 'weekStart'> = {
  businessName: 'Bayt Al Qahwa',
  description: 'Specialty coffee roastery and café selling single-origin beans, brewing gear and fresh pastries',
  audience: 'coffee lovers and young professionals',
  location: 'Riyadh',
  tone: 'friendly',
  goal: 'sales',
  platforms: ['instagram', 'tiktok', 'x'],
  language: 'both',
  postsPerDay: 1,
  occasion: 'Weekend offer: 20% off all beans',
};
