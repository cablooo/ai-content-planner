export const PLATFORMS = ['instagram', 'tiktok', 'x', 'linkedin', 'facebook'] as const;
export type Platform = (typeof PLATFORMS)[number];

export const TONES = ['friendly', 'professional', 'playful', 'luxury'] as const;
export type Tone = (typeof TONES)[number];

export const GOALS = ['awareness', 'engagement', 'sales', 'launch'] as const;
export type Goal = (typeof GOALS)[number];

export const PILLARS = ['education', 'behind_the_scenes', 'product', 'promotion', 'community', 'social_proof'] as const;
export type Pillar = (typeof PILLARS)[number];

export type Language = 'en' | 'ar' | 'both';

export interface Brief {
  businessName: string;
  description: string;
  audience: string;
  location: string;
  tone: Tone;
  goal: Goal;
  platforms: Platform[];
  language: Language;
  postsPerDay: 1 | 2;
  /** YYYY-MM-DD, the first day of the plan */
  weekStart: string;
  /** Optional campaign or occasion, e.g. "Ramadan offer: 20% off" */
  occasion: string;
}

export interface Post {
  id: string;
  /** YYYY-MM-DD */
  date: string;
  /** HH:MM, local time */
  time: string;
  platform: Platform;
  format: string;
  pillar: Pillar;
  hook: string;
  caption: string;
  hashtags: string[];
  cta: string;
  visual: string;
}

export interface Plan {
  id: string;
  brief: Brief;
  posts: Post[];
  engine: 'claude' | 'template';
  createdAt: string;
}
