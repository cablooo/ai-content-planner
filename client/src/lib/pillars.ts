import type { Pillar } from '@shared/types';

export const PILLAR_STYLE: Record<Pillar, { bg: string; fg: string }> = {
  education: { bg: '#e0f0fd', fg: '#0b5d93' },
  behind_the_scenes: { bg: '#fdf0d2', fg: '#8a4b07' },
  product: { bg: '#ece9ff', fg: '#4b3bd1' },
  promotion: { bg: '#ffe9e5', fg: '#c4321f' },
  community: { bg: '#dcf5e6', fg: '#16653f' },
  social_proof: { bg: '#fde6f1', fg: '#a01a5c' },
};
