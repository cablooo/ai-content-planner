import { byDateTime, rewritePost, templatePlan } from '@shared/generator';
import type { Brief, Plan, Post } from '@shared/types';

export interface Health {
  mode: 'claude' | 'template';
  model: string | null;
}

export interface PlannerApi {
  health(): Promise<Health>;
  plan(brief: Brief): Promise<Plan>;
  rewrite(brief: Brief, post: Post, variant: number, instruction: string): Promise<{ post: Post; engine: Plan['engine'] }>;
}

/* ---------------- HTTP (Node server) ---------------- */

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api${path}`, { method, headers: body ? { 'Content-Type': 'application/json' } : undefined, body: body ? JSON.stringify(body) : undefined });
  } catch {
    throw new Error('Can’t reach the Postwise server. Is it running on port 4500?');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message ?? `Request failed (${res.status})`);
  return data as T;
}

const httpApi: PlannerApi = {
  health: () => request('GET', '/health'),
  plan: (brief) => request('POST', '/plan', brief),
  rewrite: (brief, post, variant, instruction) => request('POST', '/plan/post', { brief, post, variant, instruction }),
};

/* ---------------- Demo (static build): the same template engine, in the browser ---------------- */

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

const demoApi: PlannerApi = {
  health: async () => ({ mode: 'template', model: null }),
  async plan(brief) {
    await wait(650);
    return { id: `p${Date.now().toString(36)}`, brief, posts: templatePlan(brief).sort(byDateTime), engine: 'template', createdAt: new Date().toISOString() };
  },
  async rewrite(brief, post, variant) {
    await wait(300);
    return { post: rewritePost(brief, post, variant), engine: 'template' };
  },
};

export const api: PlannerApi = __DEMO__ ? demoApi : httpApi;
