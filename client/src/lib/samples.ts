import { SAMPLE_BRIEF } from '@shared/generator';
import type { Brief } from '@shared/types';
import type { UiLang } from './i18n';

export type BriefDraft = Omit<Brief, 'weekStart'>;

const EN: { label: string; brief: BriefDraft }[] = [
  { label: 'Coffee roastery', brief: SAMPLE_BRIEF },
  {
    label: 'Flower studio',
    brief: {
      businessName: 'Noor Florals',
      description: 'Boutique flower studio making fresh bouquets, wedding arrangements and dried flower gifts',
      audience: 'gift buyers and brides-to-be',
      location: 'Jeddah',
      tone: 'luxury',
      goal: 'awareness',
      platforms: ['instagram', 'tiktok', 'facebook'],
      language: 'both',
      postsPerDay: 1,
      occasion: '',
    },
  },
  {
    label: 'Fitness studio',
    brief: {
      businessName: 'Pulse Studio',
      description: 'Women-only fitness studio offering reformer pilates, strength classes and personal training',
      audience: 'busy women aged 25–45',
      location: 'Al Khobar',
      tone: 'playful',
      goal: 'launch',
      platforms: ['instagram', 'tiktok', 'linkedin'],
      language: 'en',
      postsPerDay: 2,
      occasion: 'Opening week: first class free',
    },
  },
];

/** The same three businesses as EN, in the same order, written for Arabic-only posts. */
const AR: { label: string; brief: BriefDraft }[] = [
  {
    label: 'محمصة قهوة',
    brief: {
      ...SAMPLE_BRIEF,
      businessName: 'بيت القهوة',
      description: 'محمصة قهوة مختصة تبيع البن أحادي المصدر وأدوات التحضير والمخبوزات الطازجة',
      audience: 'محبو القهوة والموظفون الشباب',
      location: 'الرياض',
      language: 'ar',
      occasion: 'خصم 20% على جميع أنواع البن في نهاية الأسبوع',
    },
  },
  {
    label: 'متجر زهور',
    brief: {
      ...EN[1].brief,
      businessName: 'زهور نور',
      description: 'زهور طبيعية وباقات هدايا وتنسيقات أفراح وزهور مجففة',
      audience: 'الباحثون عن الهدايا والعرائس',
      location: 'جدة',
      language: 'ar',
    },
  },
  {
    label: 'نادي رياضي',
    brief: {
      ...EN[2].brief,
      businessName: 'نادي نبض',
      description: 'نادي نسائي يقدم حصص بيلاتس وتمارين قوة وتدريبًا شخصيًا',
      audience: 'النساء العاملات',
      location: 'الخبر',
      language: 'ar',
      occasion: 'أسبوع الافتتاح: الحصة الأولى مجانًا',
    },
  },
];

/** Ready-made briefs so the app can be tried in one click. */
export const samplesFor = (lang: UiLang) => (lang === 'ar' ? AR : EN);

/** If the brief is an untouched sample, the same sample in the other language. */
export function translatedSample(brief: Brief, to: UiLang): Brief | null {
  const i = samplesFor(to === 'ar' ? 'en' : 'ar').findIndex((s) => s.brief.businessName === brief.businessName && s.brief.description === brief.description);
  return i < 0 ? null : { ...samplesFor(to)[i].brief, weekStart: brief.weekStart };
}
