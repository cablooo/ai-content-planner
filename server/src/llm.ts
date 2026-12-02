/**
 * Claude plan generation with structured outputs: the model must return posts that match
 * the Zod schema, which the app then normalises with the same platform rules as the
 * template engine (character limits, hashtag caps).
 */
import Anthropic from '@anthropic-ai/sdk';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import { z } from 'zod';
import { weekDates } from '../../shared/dates';
import { fitToPlatform, PLATFORM_INFO } from '../../shared/platforms';
import { PILLARS, PLATFORMS, type Brief, type Post } from '../../shared/types';
import { config } from './config';

const PostSchema = z.object({
  date: z.string().describe('YYYY-MM-DD, one of the plan dates'),
  time: z.string().describe('HH:MM local posting time'),
  platform: z.enum(PLATFORMS),
  format: z.string().describe('e.g. Carousel, Reel, Thread, Story, Text post'),
  pillar: z.enum(PILLARS),
  hook: z.string().describe('Scroll-stopping first line'),
  caption: z.string().describe('Full caption, platform-appropriate length, no hashtags'),
  hashtags: z.array(z.string()).describe('Without the # sign'),
  cta: z.string().describe('Call to action'),
  visual: z.string().describe('Brief for the photo/video/graphic'),
});
const PlanSchema = z.object({ posts: z.array(PostSchema) });
const SinglePostSchema = z.object({ post: PostSchema });

const SYSTEM = `You are a social media strategist for small businesses in Saudi Arabia and the Gulf.
Write content that sounds human and specific to the business — no generic filler, no invented facts, prices or awards beyond what the brief states.
Respect platform norms: X posts under 260 characters; LinkedIn more professional; TikTok and Reels need a hook in the first second.
Mix content pillars across the week to support the stated goal. When Arabic is requested, write natural Gulf-friendly Modern Standard Arabic.`;

function describeBrief(b: Brief): string {
  const lang = b.language === 'both' ? 'Bilingual: English first, then Arabic, separated by a line with "—"' : b.language === 'ar' ? 'Arabic only' : 'English only';
  return [
    `Business: ${b.businessName}`,
    `What they do: ${b.description}`,
    `Audience: ${b.audience || 'general customers'}`,
    `Location: ${b.location || 'Saudi Arabia'}`,
    `Tone: ${b.tone}`,
    `Goal for the week: ${b.goal}`,
    b.occasion ? `Campaign / occasion: ${b.occasion}` : 'No special campaign this week.',
    `Language: ${lang}`,
    `Platforms: ${b.platforms.map((p) => PLATFORM_INFO[p].label).join(', ')}`,
  ].join('\n');
}

let client: Anthropic | null = null;
const getClient = () => (client ??= new Anthropic({ apiKey: config.anthropicApiKey, maxRetries: 2 }));

async function parse<T extends z.ZodType>(schema: T, prompt: string): Promise<z.infer<T>> {
  const response = await getClient().beta.messages.parse({
    model: config.claudeModel,
    max_tokens: 16000,
    system: SYSTEM,
    output_config: { effort: config.claudeEffort, format: betaZodOutputFormat(schema) },
    // If a safety classifier declines, the API retries on a fallback model in the same call.
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    messages: [{ role: 'user', content: prompt }],
  });
  if (response.stop_reason === 'refusal' || !response.parsed_output) {
    throw new Error(`No structured output (stop_reason: ${response.stop_reason})`);
  }
  return response.parsed_output;
}

export async function planWithClaude(brief: Brief): Promise<Post[]> {
  const dates = weekDates(brief.weekStart);
  const prompt = `${describeBrief(brief)}

Create a 7-day content plan with exactly ${brief.postsPerDay} post(s) per day for these dates: ${dates.join(', ')}.
Spread posts across the listed platforms and pick realistic posting times for Saudi audiences.`;
  const { posts } = await parse(PlanSchema, prompt);
  const allowed = new Set(dates);
  return posts
    .filter((p) => allowed.has(p.date) && brief.platforms.includes(p.platform))
    .map((p, i) => fitToPlatform({ ...p, id: `${p.date}-${i}` }));
}

export async function rewriteWithClaude(brief: Brief, post: Post, instruction: string): Promise<Post> {
  const prompt = `${describeBrief(brief)}

Rewrite this ${PLATFORM_INFO[post.platform].label} post. Keep the date (${post.date}), platform and pillar.
${instruction ? `Instruction from the user: ${instruction}` : 'Make it fresher and more engaging.'}

Current post:
${JSON.stringify({ hook: post.hook, caption: post.caption, hashtags: post.hashtags, cta: post.cta, visual: post.visual, format: post.format, time: post.time })}`;
  const { post: next } = await parse(SinglePostSchema, prompt);
  return fitToPlatform({ ...next, id: post.id, date: post.date, platform: post.platform, pillar: post.pillar });
}
