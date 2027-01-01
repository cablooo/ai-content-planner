# Postwise: AI content planner

Postwise turns **a short description of a small business into a week of social media posts**. Each post comes with a hook, caption, hashtags, call to action and a brief for the photo or video. The posts appear in a **calendar** where you can edit, regenerate and drag them between days, then **export** the week as CSV, iCalendar or Markdown.

It's built with **React and Node/Express**. Plans are written by **Claude** when an API key is set, and by a built-in template engine when it isn't, so the app works fully **without a paid key**.

**Live demo:** https://cablooo.github.io/ai-content-planner/
The demo runs the template engine in your browser. Pick a sample business or describe your own.

![Week calendar](docs/screenshots/calendar.png)

## Features

- **Brief → plan.**
  - Inputs: business name, what it sells, audience, city, goal (awareness, engagement, sales or launch), campaign or offer, platforms, tone, language and posts per day.
  - Output: 7 days of posts, starting on the week you pick (Sunday by default, the start of the Saudi working week).
- **Balanced weeks.** Each goal has its own mix of content pillars: education, behind the scenes, product spotlight, promotion, community and social proof. A sales week leans on offers; an awareness week on education and stories. Promotions run in order across the week: announcement, reminder, tag-a-friend, then last chance.
- **Platform-aware.**
  - Every post is checked against its platform's character limit and hashtag cap. X posts stay under 280 characters.
  - Formats suit the platform: carousels and Reels, short video, threads and polls, document carousels.
  - Posting times are typical for each platform.
- **English and Arabic interface.** A language button switches the whole screen, including right-to-left layout and dates. `?lang=ar` or `?lang=en` in the link opens it in that language.
- **English, Arabic or bilingual posts.** Bilingual captions put English first, then Arabic. Text direction is set per paragraph so both read correctly. City names are translated and Arabic hashtags added.
- **Calendar editor.**
  - Click a post to edit every field, with a live length meter against the platform limit.
  - Drag a post to another day, or change its date, time, format or pillar.
  - **Regenerate** a post (Claude can follow an instruction like "shorter" or "add a question"), with **Undo**.
- **Review view.** Every post in full, ready for proofreading. It's the default on mobile.
- **Export.**
  - **CSV** with a UTF-8 BOM, so Excel shows Arabic correctly; it works with bulk schedulers.
  - **.ics** calendar file (RFC 5545, with line folding) to import into Google, Apple or Outlook calendars.
  - **Markdown**, or copy the whole plan to the clipboard.
- **Saved plans.** The last 8 plans, including your edits, are kept in the browser.

| Post editor | Review view (bilingual) |
| --- | --- |
| ![Post editor with preview](docs/screenshots/editor.png) | ![Review view](docs/screenshots/review.png) |

## Two engines

| | Claude (`ANTHROPIC_API_KEY` set) | Template engine (default) |
| --- | --- | --- |
| Plan | `client.beta.messages.parse` with a **Zod schema** (`betaZodOutputFormat`), so the response is always a typed list of posts | Pillar schedules per goal, 2–4 wordings per pillar, filled from the description (product phrases, keywords, audience, city, offer) |
| Tone | Written in the requested tone | A tone pass: professional and luxury drop emoji and exclamation marks; playful adds emoji to hooks |
| Regenerate | Rewrites one post, optionally following your instruction | Picks alternative wording for the same slot |
| Safety net | Output is filtered to the plan's dates and platforms, then passed through the same `fitToPlatform` limits. Any API error, refusal or empty answer falls back to the template engine. | Deterministic: the same brief gives the same plan |

**Claude settings:**
- model `claude-opus-5-5` (`CLAUDE_MODEL`) at effort `medium` (`CLAUDE_EFFORT`)
- server-side refusal fallback (`fallbacks: "default"`)
- the system prompt asks for content specific to the business, with no invented prices, awards or facts beyond the brief

The template engine, platform rules and exporters live in `shared/` and are used by both the server and the browser. That's how the GitHub Pages demo works with no backend.

## Tech stack

| Layer | Tools |
| --- | --- |
| Frontend | React 19, TypeScript, Vite, Tailwind CSS v4, lucide-react, native drag and drop |
| Backend | Node.js, Express 5, Anthropic TypeScript SDK (structured outputs), Zod |
| Shared | Template generator, platform limits, date helpers, CSV / iCalendar / Markdown exporters |
| Tooling | npm workspaces, tsx, node:test, ESLint, gh-pages |

## Getting started

```bash
git clone https://github.com/cablooo/ai-content-planner.git
cd ai-content-planner
npm install
cp server/.env.example server/.env     # optional: add ANTHROPIC_API_KEY for Claude-written plans
npm run dev
```

- App: http://localhost:5180
- API: http://localhost:4500

`server/.env` is git-ignored, so never commit it. Without a key, the server prints `template mode` and everything still works.

| Command | What it does |
| --- | --- |
| `npm test` | 10 tests covering plan size and dates, platform limits in every language and tone, determinism and tone, regenerate, validation errors, the LLM path and its fallback (injected planner), and CSV / ICS / API export. No real API calls. |
| `npm run build && npm start` | Production build served by Express on port 4500 |
| `npm run typecheck` / `npm run lint` | TypeScript and ESLint |
| `npm run deploy` | Publish the static demo to GitHub Pages |

## API

| Method | Endpoint | Body | Returns |
| --- | --- | --- | --- |
| GET | `/api/health` | | Engine in use and model |
| POST | `/api/plan` | Brief | `Plan` with `engine: "claude" \| "template"` |
| POST | `/api/plan/post` | `{ brief, post, variant, instruction? }` | `{ post, engine }`: one rewritten post |
| POST | `/api/export/:format` | `{ plan }` | `csv`, `ics` or `md` file download |

Invalid briefs get a readable 400, for example `platforms: Pick at least one platform.`

## Project structure

```
shared/      types, generator (template engine), platform rules, dates, exporters
server/src/  config, llm (Claude structured outputs), app (routes + fallback), index
server/test/ node:test API and engine tests
client/src/  App, api (HTTP or in-browser), components (BriefForm, WeekCalendar, PostDrawer, …)
```

![Mobile review view](docs/screenshots/mobile.png)

## What I learned

- **Post-process LLM output; don't trust it.** Even with a schema, a model can return a date outside the week or a 320-character X post. Running both engines through the same `fitToPlatform` step and date filter means the UI never has to guess which engine wrote a post.
- **Templates need more care than they look.** The first version picked "specialty" as the product keyword, put English words inside Arabic captions, repeated the same promotion on a single day, and left "20% off Our thank-you" after stripping emoji. Small fixes (product-phrase extraction, Arabic city names, ordering promotions across the week, turning an emoji at a sentence end into a full stop) made the output read as if a person wrote it.
- **Bilingual text needs direction per paragraph.** One `dir="auto"` on a caption that starts in English renders the Arabic half left-aligned. Splitting on blank lines and setting direction per paragraph fixed it.
- **Standards matter for export.** iCalendar lines must be folded at 75 *octets*, not characters (Arabic is 2 bytes per letter), and Excel needs a BOM to read UTF-8 CSV. Small details, but without them the exports break in real tools.

## License

MIT. The sample businesses are fictional.
