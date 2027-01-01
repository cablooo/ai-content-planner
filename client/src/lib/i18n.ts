import { useSyncExternalStore } from 'react';

export type UiLang = 'en' | 'ar';

const KEY = 'postwise.lang';

/** Arabic interface text, keyed by the English text. Anything missing falls back to English. */
const AR: Record<string, string> = {
  // Sidebar
  'A week of posts,': 'منشورات أسبوع كامل',
  'from one paragraph.': 'من فقرة واحدة.',
  'Describe the business, pick a goal and platforms, and get a balanced 7-day plan you can edit, reschedule and export.':
    'صف نشاطك التجاري واختر الهدف والمنصات، واحصل على خطة متوازنة لسبعة أيام يمكنك تعديلها وإعادة جدولتها وتصديرها.',
  'No sign-up. Your plans stay in this browser.': 'بدون تسجيل. خططك تبقى محفوظة في هذا المتصفح.',
  'Ready-made templates': 'قوالب جاهزة',
  'Writing with {model}': 'الكتابة بواسطة {model}',
  'Try a sample': 'جرّب مثالًا',
  'Business name': 'اسم النشاط',
  'e.g. Bayt Al Qahwa': 'مثال: بيت القهوة',
  'What do you sell?': 'ماذا تبيع؟',
  'One or two sentences, e.g. “Specialty coffee roastery selling single-origin beans and brewing gear”': 'جملة أو جملتان، مثال: «محمصة قهوة مختصة تبيع البن وأدوات التحضير»',
  Audience: 'الجمهور',
  'Who buys?': 'من يشتري؟',
  City: 'المدينة',
  Riyadh: 'الرياض',
  'Goal this week': 'هدف الأسبوع',
  Goal: 'الهدف',
  Awareness: 'الانتشار',
  'Get discovered': 'ليتعرف الناس عليك',
  Engagement: 'التفاعل',
  'Start conversations': 'ابدأ الحوار مع جمهورك',
  Sales: 'المبيعات',
  'Drive orders': 'زيادة الطلبات',
  Launch: 'الإطلاق',
  'Announce something new': 'أعلن عن شيء جديد',
  'Campaign or offer': 'حملة أو عرض',
  optional: 'اختياري',
  'e.g. Weekend offer: 20% off': 'مثال: خصم 20% في نهاية الأسبوع',
  Platforms: 'المنصات',
  '{n} selected': 'المحدد: {n}',
  Tone: 'الأسلوب',
  Friendly: 'ودود',
  Professional: 'رسمي',
  Playful: 'مرح',
  Luxury: 'فاخر',
  'Post language': 'لغة المنشورات',
  Both: 'كلاهما',
  'Posts / day': 'منشورات اليوم',
  'Posts per day': 'عدد المنشورات في اليوم',
  'Week starting': 'بداية الأسبوع',
  'Writing your week…': 'جارٍ كتابة أسبوعك…',
  'Generate week': 'أنشئ خطة الأسبوع',

  // Plan
  'Live demo:': 'نسخة تجريبية:',
  'pick a sample or describe your own business. The posts here come from ready-made templates; the full version is built to write them with AI.':
    'اختر مثالًا أو صف نشاطك. المنشورات هنا من قوالب جاهزة، والنسخة الكاملة مصممة لكتابتها بالذكاء الاصطناعي.',
  'Week of {range}': 'أسبوع {range}',
  'Written by Claude': 'كتابة Claude',
  'Saved plans': 'الخطط المحفوظة',
  '{n} posts': 'المنشورات: {n}',
  View: 'العرض',
  Calendar: 'التقويم',
  Review: 'المراجعة',
  'Click a post to edit it, or drag it to another day.': 'اضغط على المنشور لتعديله، أو اسحبه إلى يوم آخر.',
  'Every post in full, ready to proofread.': 'كل المنشورات كاملة وجاهزة للمراجعة.',
  'Your week will appear here': 'سيظهر أسبوعك هنا',
  'Fill in the brief and press Generate. You’ll get a calendar of posts with hooks, captions, hashtags and visual ideas for each platform.':
    'املأ البيانات واضغط «أنشئ خطة الأسبوع». ستحصل على تقويم منشورات فيه العناوين والنصوص والوسوم وأفكار الصور لكل منصة.',
  'Generating plan': 'جارٍ إنشاء الخطة',
  'Rest day — drop a post here': 'يوم راحة، اسحب منشورًا إلى هنا',
  Posts: 'المنشورات',
  '{n} over the limit': 'تجاوز الحد: {n}',
  'All within limits': 'كلها ضمن الحد',
  'Platform mix': 'توزيع المنصات',
  'Content pillars': 'محاور المحتوى',
  'Download .{format} ({hint})': 'تنزيل ملف ‎.{format} ({hint})',
  'Calendar file': 'ملف تقويم',
  'Copy all': 'نسخ الكل',
  Copied: 'تم النسخ',

  // Editor
  'Edit post': 'تعديل المنشور',
  '{platform} post': 'منشور {platform}',
  'Close editor': 'إغلاق المحرر',
  'Not quite right?': 'لم يعجبك النص؟',
  'Optional: “shorter”, “add a question”, “mention delivery”…': 'اختياري: «أقصر»، «أضف سؤالًا»، «اذكر التوصيل»…',
  'Get a different wording for this post.': 'احصل على صياغة مختلفة لهذا المنشور.',
  'Rewriting…': 'جارٍ إعادة الكتابة…',
  Regenerate: 'صياغة أخرى',
  Undo: 'تراجع',
  Day: 'اليوم',
  Time: 'الوقت',
  Format: 'الشكل',
  'Content pillar': 'محور المحتوى',
  Hook: 'العنوان الجاذب',
  Caption: 'النص',
  Hashtags: 'الوسوم',
  '{n} recommended': 'الموصى به {n}',
  'Length on {platform}': 'الطول على {platform}',
  'Call to action': 'الدعوة لاتخاذ إجراء',
  'Visual brief': 'وصف الصورة أو الفيديو',
  Preview: 'معاينة',
  'Copy post': 'نسخ المنشور',
  Remove: 'حذف',

  // Platforms, pillars and formats
  Instagram: 'إنستغرام',
  TikTok: 'تيك توك',
  X: 'إكس',
  LinkedIn: 'لينكدإن',
  Facebook: 'فيسبوك',
  Education: 'تثقيف',
  'Behind the scenes': 'خلف الكواليس',
  'Product spotlight': 'منتج مميز',
  Promotion: 'عرض ترويجي',
  Community: 'تفاعل المجتمع',
  'Social proof': 'آراء العملاء',
  Carousel: 'صور متتابعة',
  Reel: 'ريلز',
  'Single image': 'صورة واحدة',
  Story: 'قصة',
  'Short video': 'فيديو قصير',
  'Photo carousel': 'صور متتابعة',
  Post: 'منشور',
  Thread: 'سلسلة',
  Poll: 'استطلاع',
  'Text post': 'منشور نصي',
  'Document carousel': 'مستند متتابع',
  'Image post': 'منشور بصورة',
  Video: 'فيديو',
  Event: 'فعالية',

  // Relative time
  'just now': 'الآن',
  '{n} min ago': 'قبل {n} د',
  '{n} h ago': 'قبل {n} س',
  '{n} d ago': 'قبل {n} ي',
};

/** ?lang=ar in the link wins, then the saved choice, then the browser's language. */
function initialLang(): UiLang {
  const asked = new URLSearchParams(window.location.search).get('lang');
  if (asked === 'ar' || asked === 'en') return asked;
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === 'ar' || saved === 'en') return saved;
  } catch {
    // storage blocked: fall through to the browser's language
  }
  return navigator.language.toLowerCase().startsWith('ar') ? 'ar' : 'en';
}

let lang: UiLang = initialLang();
const listeners = new Set<() => void>();

function applyToDocument() {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.title = lang === 'ar' ? 'Postwise · مخطط المحتوى الأسبوعي' : 'Postwise · Weekly content planner';
}
applyToDocument();

export const getLang = () => lang;

export function setLang(next: UiLang): void {
  lang = next;
  try {
    localStorage.setItem(KEY, next);
  } catch {
    // storage blocked: the choice lasts until the page is closed
  }
  applyToDocument();
  listeners.forEach((l) => l());
}

/** Used once in App; its re-render refreshes every component below it. */
export const useLang = (): UiLang =>
  useSyncExternalStore((l) => {
    listeners.add(l);
    return () => listeners.delete(l);
  }, getLang);

/** Interface text in the current language, with {placeholders} filled in. */
export function tr(text: string, vars: Record<string, string | number> = {}): string {
  const out = lang === 'ar' ? (AR[text] ?? text) : text;
  return Object.entries(vars).reduce((s, [k, v]) => s.replaceAll(`{${k}}`, String(v)), out);
}

/** Arabic month and day names, but Gregorian dates and the same digits as the rest of the app. */
export const dateLocale = () => (lang === 'ar' ? 'ar-u-ca-gregory-nu-latn' : 'en-GB');
