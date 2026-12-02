import fs from 'node:fs';
import path from 'node:path';
import cors from 'cors';
import express, { type ErrorRequestHandler } from 'express';
import { z, ZodError } from 'zod';
import { AppError } from '../../shared/errors';
import { toCsv, toIcs, toMarkdown } from '../../shared/exporters';
import { byDateTime, rewritePost, templatePlan } from '../../shared/generator';
import { GOALS, PILLARS, PLATFORMS, TONES, type Brief, type Plan, type Post } from '../../shared/types';
import { config, useClaude } from './config';
import { planWithClaude, rewriteWithClaude } from './llm';

export type Planner = (brief: Brief) => Promise<Post[]>;
export type Rewriter = (brief: Brief, post: Post, instruction: string) => Promise<Post>;

const briefSchema = z.object({
  businessName: z.string().trim().min(1).max(80),
  description: z.string().trim().min(10, 'Describe the business in a sentence or two.').max(600),
  audience: z.string().trim().max(120).default(''),
  location: z.string().trim().max(60).default(''),
  tone: z.enum(TONES),
  goal: z.enum(GOALS),
  platforms: z
    .array(z.enum(PLATFORMS))
    .min(1, 'Pick at least one platform.')
    .transform((list) => [...new Set(list)]),
  language: z.enum(['en', 'ar', 'both']),
  postsPerDay: z.union([z.literal(1), z.literal(2)]),
  weekStart: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD.'),
  occasion: z.string().trim().max(120).default(''),
});

const postSchema = z.object({
  id: z.string().min(1).max(40),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  time: z.string().regex(/^\d{2}:\d{2}$/),
  platform: z.enum(PLATFORMS),
  format: z.string().max(40),
  pillar: z.enum(PILLARS),
  hook: z.string().max(300),
  caption: z.string().max(6000),
  hashtags: z.array(z.string().max(60)).max(30),
  cta: z.string().max(300),
  visual: z.string().max(600),
});

const rewriteSchema = z.object({
  brief: briefSchema,
  post: postSchema,
  variant: z.number().int().min(0).max(1000).default(1),
  instruction: z.string().trim().max(300).default(''),
});

const exportSchema = z.object({
  plan: z.object({ id: z.string().max(40), brief: briefSchema, posts: z.array(postSchema).max(100), engine: z.enum(['claude', 'template']), createdAt: z.string() }),
});

const EXPORTS = {
  csv: { type: 'text/csv; charset=utf-8', render: (p: Plan) => toCsv(p) },
  ics: { type: 'text/calendar; charset=utf-8', render: (p: Plan) => toIcs(p) },
  md: { type: 'text/markdown; charset=utf-8', render: (p: Plan) => toMarkdown(p) },
} as const;

export function createApp(options: { planner?: Planner; rewriter?: Rewriter } = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.use(cors());
  app.use(express.json({ limit: '300kb' }));
  const api = express.Router();

  const planner = () => options.planner ?? (useClaude() ? planWithClaude : null);
  const rewriter = () => options.rewriter ?? (useClaude() ? rewriteWithClaude : null);

  api.get('/health', (_req, res) => {
    res.json({ ok: true, mode: useClaude() ? 'claude' : 'template', model: useClaude() ? config.claudeModel : null });
  });

  /** Generates a week. Claude when configured; any failure (or an empty answer) falls back to templates. */
  api.post('/plan', async (req, res) => {
    const brief = briefSchema.parse(req.body) as Brief;
    let posts: Post[] = [];
    let engine: Plan['engine'] = 'template';
    const llm = planner();
    if (llm) {
      try {
        posts = await llm(brief);
        if (posts.length === 0) throw new Error('Empty plan');
        engine = 'claude';
      } catch (err) {
        console.error('Claude planning failed, using templates:', (err as Error).message);
      }
    }
    if (engine === 'template') posts = templatePlan(brief);
    const plan: Plan = { id: `p${Date.now().toString(36)}`, brief, posts: posts.sort(byDateTime), engine, createdAt: new Date().toISOString() };
    res.json(plan);
  });

  /** Rewrites one post, optionally following a short instruction ("shorter", "more playful"…). */
  api.post('/plan/post', async (req, res) => {
    const { brief, post, variant, instruction } = rewriteSchema.parse(req.body);
    const llm = rewriter();
    if (llm) {
      try {
        res.json({ post: await llm(brief as Brief, post, instruction), engine: 'claude' });
        return;
      } catch (err) {
        console.error('Claude rewrite failed, using templates:', (err as Error).message);
      }
    }
    res.json({ post: rewritePost(brief as Brief, post, variant), engine: 'template' });
  });

  /** Server-side export, for API users; the web app builds the same files in the browser. */
  api.post('/export/:format', (req, res) => {
    const format = EXPORTS[req.params.format as keyof typeof EXPORTS];
    if (!format) throw new AppError(404, 'unknown_format', 'Use csv, ics or md.');
    const { plan } = exportSchema.parse(req.body);
    const slug = plan.brief.businessName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'plan';
    res.setHeader('Content-Disposition', `attachment; filename="${slug}-${plan.brief.weekStart}.${req.params.format}"`);
    res.type(format.type).send(format.render(plan as Plan));
  });

  api.use((_req, res) => {
    res.status(404).json({ error: 'not_found', message: 'Unknown API route.' });
  });
  app.use('/api', api);

  if (fs.existsSync(config.clientDist)) {
    app.use(express.static(config.clientDist));
    app.get(/^(?!\/api).*/, (_req, res) => {
      res.sendFile(path.join(config.clientDist, 'index.html'));
    });
  }

  const onError: ErrorRequestHandler = (err, _req, res, _next) => {
    if (err instanceof ZodError) {
      res.status(400).json({ error: 'validation_error', message: err.issues.map((i) => `${i.path.join('.') || 'body'}: ${i.message}`).join('; ') });
      return;
    }
    if (err instanceof AppError) {
      res.status(err.status).json({ error: err.code, message: err.message });
      return;
    }
    if (err?.type === 'entity.parse.failed') {
      res.status(400).json({ error: 'bad_json', message: 'Request body is not valid JSON.' });
      return;
    }
    console.error(err);
    res.status(500).json({ error: 'server_error', message: 'Something went wrong.' });
  };
  app.use(onError);
  return app;
}
