import { SAMPLE_BRIEF } from '@shared/generator';
import type { Brief } from '@shared/types';

export type BriefDraft = Omit<Brief, 'weekStart'>;

/** Ready-made briefs so the app can be tried in one click. */
export const SAMPLES: { label: string; brief: BriefDraft }[] = [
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
