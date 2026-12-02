import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { after, describe, it } from 'node:test';
import { weekDates } from '../../shared/dates';
import { toCsv, toIcs } from '../../shared/exporters';
import { SAMPLE_BRIEF, templatePlan } from '../../shared/generator';
import { PLATFORM_INFO, publishedText } from '../../shared/platforms';
import type { Brief, Plan, Post } from '../../shared/types';
import { createApp } from '../src/app';
import { config } from '../src/config';

config.llmMode = 'mock'; // tests never call the real API

const servers: { close(): void }[] = [];
after(() => servers.forEach((s) => s.close()));

async function start(options: Parameters<typeof createApp>[0] = {}) {
  const server = createApp(options).listen(0);
  servers.push(server);
  await new Promise((r) => server.once('listening', r));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return async (method: string, path: string, body?: unknown): Promise<{ status: number; body: any; text: string; headers: Headers }> => {
    const res = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
    const text = await res.text();
    let json: unknown = null;
    try {
      json = JSON.parse(text);
    } catch {
      // not JSON (exports)
    }
    return { status: res.status, body: json, text, headers: res.headers };
  };
}

const brief: Brief = { ...SAMPLE_BRIEF, weekStart: '2026-12-06' };

describe('template engine', () => {
  it('plans 7 days × postsPerDay on the right dates, rotating platforms', async () => {
    const call = await start();
    const { status, body: plan } = await call('POST', '/plan', { ...brief, postsPerDay: 2 });
    assert.equal(status, 200);
    assert.equal(plan.engine, 'template');
    assert.equal(plan.posts.length, 14);
    const dates = weekDates('2026-12-06');
    assert.deepEqual([...new Set(plan.posts.map((p: Post) => p.date))], dates);
    assert.deepEqual(new Set(plan.posts.map((p: Post) => p.platform)), new Set(brief.platforms));
    // sorted by date then time
    const keys = plan.posts.map((p: Post) => `${p.date} ${p.time}`);
    assert.deepEqual(keys, [...keys].sort());
  });

  it('respects each platform’s character and hashtag limits', () => {
    for (const language of ['en', 'ar', 'both'] as const) {
      for (const tone of ['friendly', 'professional', 'playful', 'luxury'] as const) {
        const posts = templatePlan({ ...brief, language, tone, platforms: ['instagram', 'tiktok', 'x', 'linkedin', 'facebook'], postsPerDay: 2 });
        for (const p of posts) {
          const info = PLATFORM_INFO[p.platform];
          assert.ok(publishedText(p).length <= info.maxChars, `${p.platform} ${language} over limit: ${publishedText(p).length}`);
          assert.ok(p.hashtags.length <= info.maxHashtags, `${p.platform} has ${p.hashtags.length} hashtags`);
          assert.equal(new Set(p.hashtags).size, p.hashtags.length, 'duplicate hashtags');
          assert.ok(!/\{\w+\}/.test(p.caption + p.hook + p.cta + p.visual), `unfilled placeholder in ${p.id}`);
        }
      }
    }
  });

  it('is deterministic and applies tone', () => {
    assert.deepEqual(templatePlan(brief), templatePlan(brief));
    const pro = templatePlan({ ...brief, tone: 'professional', language: 'en' });
    assert.ok(pro.every((p) => !/\p{Extended_Pictographic}/u.test(p.caption + p.hook)), 'professional tone has no emoji');
  });

  it('regenerates a post with new wording but the same slot', async () => {
    const call = await start();
    const { body: plan } = await call('POST', '/plan', { ...brief, language: 'en' });
    const original: Post = plan.posts.find((p: Post) => p.platform === 'instagram');
    const { status, body } = await call('POST', '/plan/post', { brief: plan.brief, post: original, variant: 1 });
    assert.equal(status, 200);
    assert.equal(body.engine, 'template');
    assert.equal(body.post.id, original.id);
    assert.equal(body.post.date, original.date);
    assert.equal(body.post.platform, original.platform);
    assert.equal(body.post.pillar, original.pillar);
    assert.notEqual(body.post.hook, original.hook);
  });
});

describe('validation', () => {
  it('rejects incomplete briefs with a readable 400', async () => {
    const call = await start();
    const noPlatforms = await call('POST', '/plan', { ...brief, platforms: [] });
    assert.equal(noPlatforms.status, 400);
    assert.match(noPlatforms.body.message, /platforms: Pick at least one platform/);
    const badDate = await call('POST', '/plan', { ...brief, weekStart: '06/12/2026', description: 'short' });
    assert.equal(badDate.status, 400);
    assert.match(badDate.body.message, /description/);
    assert.match(badDate.body.message, /weekStart/);
    assert.equal((await call('POST', '/plan', { ...brief, platforms: ['myspace'] })).status, 400);
  });
});

describe('Claude engine (injected)', () => {
  it('uses the LLM plan when it succeeds', async () => {
    const fake: Post = { ...templatePlan(brief)[0], hook: 'From the model', id: 'x' };
    const call = await start({ planner: async () => [fake] });
    const { body: plan } = await call('POST', '/plan', brief);
    assert.equal(plan.engine, 'claude');
    assert.equal(plan.posts[0].hook, 'From the model');
  });

  it('falls back to templates when the LLM fails or returns nothing', async () => {
    for (const planner of [async () => Promise.reject(new Error('overloaded')), async () => []]) {
      const call = await start({ planner, rewriter: async () => Promise.reject(new Error('down')) });
      const { status, body: plan } = await call('POST', '/plan', brief);
      assert.equal(status, 200);
      assert.equal(plan.engine, 'template');
      assert.equal(plan.posts.length, 7);
      const rewrite = await call('POST', '/plan/post', { brief, post: plan.posts[0], variant: 1 });
      assert.equal(rewrite.body.engine, 'template');
    }
  });
});

describe('exports', () => {
  const plan: Plan = { id: 'ptest', brief, posts: templatePlan(brief), engine: 'template', createdAt: '2026-12-01T10:00:00.000Z' };

  it('builds CSV with one row per post and quoted multi-line text', () => {
    const csv = toCsv(plan);
    assert.ok(csv.startsWith('﻿Date,Time,Platform'));
    // header + 7 records; captions contain newlines so count record starts instead of lines
    assert.equal(csv.match(/\r\n2026-12-\d\d,/g)?.length, 7);
  });

  it('builds a valid, folded iCalendar file', () => {
    const ics = toIcs(plan, new Date('2026-12-01T10:00:00Z'));
    assert.equal(ics.match(/BEGIN:VEVENT/g)?.length, 7);
    assert.match(ics, /DTSTAMP:20261201T100000Z/);
    for (const line of ics.split('\r\n')) assert.ok(new TextEncoder().encode(line).length <= 75, `line too long: ${line}`);
    assert.ok(ics.endsWith('END:VCALENDAR\r\n'));
  });

  it('serves exports over the API with a download filename', async () => {
    const call = await start();
    const res = await call('POST', '/export/ics', { plan });
    assert.equal(res.status, 200);
    assert.match(res.headers.get('content-type')!, /text\/calendar/);
    assert.match(res.headers.get('content-disposition')!, /bayt-al-qahwa-2026-12-06\.ics/);
    assert.equal((await call('POST', '/export/pdf', { plan })).status, 404);
  });
});
