import type { Pillar, Platform, Post } from './types';

export const PLATFORM_INFO: Record<Platform, { label: string; color: string; maxChars: number; maxHashtags: number; formats: string[]; bestTimes: string[] }> = {
  instagram: { label: 'Instagram', color: '#e1306c', maxChars: 2200, maxHashtags: 8, formats: ['Carousel', 'Reel', 'Single image', 'Story'], bestTimes: ['12:30', '20:30'] },
  tiktok: { label: 'TikTok', color: '#00a9a5', maxChars: 2200, maxHashtags: 5, formats: ['Short video', 'Photo carousel'], bestTimes: ['19:00', '21:30'] },
  x: { label: 'X', color: '#111111', maxChars: 280, maxHashtags: 2, formats: ['Post', 'Thread', 'Poll'], bestTimes: ['09:00', '17:30'] },
  linkedin: { label: 'LinkedIn', color: '#0a66c2', maxChars: 3000, maxHashtags: 3, formats: ['Text post', 'Document carousel', 'Image post'], bestTimes: ['08:30', '12:00'] },
  facebook: { label: 'Facebook', color: '#1877f2', maxChars: 5000, maxHashtags: 3, formats: ['Image post', 'Video', 'Event'], bestTimes: ['13:00', '19:30'] },
};

export const PILLAR_LABELS: Record<Pillar, string> = {
  education: 'Education',
  behind_the_scenes: 'Behind the scenes',
  product: 'Product spotlight',
  promotion: 'Promotion',
  community: 'Community',
  social_proof: 'Social proof',
};

/** Full text as it would be published: caption + hashtags. */
export function publishedText(post: Pick<Post, 'caption' | 'hashtags'>): string {
  const tags = post.hashtags.map((h) => (h.startsWith('#') ? h : `#${h}`)).join(' ');
  return tags ? `${post.caption}\n\n${tags}` : post.caption;
}

/**
 * Enforces each platform's limits regardless of which engine wrote the post:
 * trims hashtags to the platform's cap and shortens the caption to fit the character limit.
 */
export function fitToPlatform(post: Post): Post {
  const info = PLATFORM_INFO[post.platform];
  const hashtags = [...new Set(post.hashtags.map((h) => h.replace(/^#+/, '').replace(/\s+/g, '')).filter(Boolean))].slice(0, info.maxHashtags);
  let caption = post.caption.trim();
  const tagLength = hashtags.length ? hashtags.reduce((n, h) => n + h.length + 2, 1) : 0;
  const budget = info.maxChars - tagLength;
  if (caption.length > budget) {
    const cut = caption.slice(0, budget - 1);
    caption = `${cut.slice(0, Math.max(cut.lastIndexOf(' '), budget - 40)).trimEnd()}…`;
  }
  return { ...post, caption, hashtags };
}
