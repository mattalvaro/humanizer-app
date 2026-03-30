# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev          # Dev server at http://localhost:3000
npm run build        # Production build
npm test             # Run all tests (vitest)
npm run test:watch   # Watch mode
npx vitest run lib/__tests__/schemas.test.ts   # Single test file
npm run lint         # ESLint
```

Deploy: `vercel deploy --prod` (requires `vercel link` first)

## Architecture

Next.js 16 App Router app that rewrites AI-generated text to sound human, with before/after AI detection scoring. Stateless — no database.

### Three-phase flow

1. User pastes text, clicks Humanize
2. `scoreText` server action scores the original (structured output via `generateText` + `Output.object()`)
3. `/api/humanize` route streams the rewritten text (via `streamText`)
4. `scoreText` scores the result automatically

### Key files

- **`lib/prompts.ts`** — The core IP. Two system prompts: `SCORE_SYSTEM_PROMPT` (25 AI detection patterns across 5 categories) and `HUMANIZE_SYSTEM_PROMPT` (two-pass rewrite with soul injection). Changes here directly affect output quality.
- **`lib/actions.ts`** — `scoreText` server action. Uses `generateText` + `Output.object()` with `result.output` (not `result.object`).
- **`lib/schemas.ts`** — Zod v4 schema for structured score output. Categories: content, language, style, communication, filler.
- **`app/api/humanize/route.ts`** — Streaming POST endpoint. Returns `result.toTextStreamResponse()`.
- **`components/humanizer.tsx`** — Main client component. Orchestrates the three-phase flow with state management.
- **`proxy.ts`** — Clerk middleware (Next.js 16 uses `proxy.ts`, not `middleware.ts`). Protects `/dashboard(.*)`.

### Auth

Clerk via Vercel Marketplace. Unauthenticated users see landing page (`/`), authenticated users redirect to `/dashboard`. Sign-in/sign-up use Clerk's catch-all route pattern `[[...sign-in]]`.

### AI Gateway

Model `anthropic/claude-sonnet-4.6` accessed via plain string — routes through Vercel AI Gateway with OIDC auth. No direct API keys in code. The `as any` cast on the model string in `actions.ts` is intentional (TypeScript expects a LanguageModel object but Gateway resolves strings at runtime).

### UI

shadcn/ui v4 (uses @base-ui/react, NOT Radix). `asChild` prop is not available — use `buttonVariants()` with `className` instead. Dark mode with Geist fonts. Score badges are color-coded: red (70-100), yellow (30-69), green (0-29).

## Gotchas

- **AI SDK v6**: `generateText` with `Output.object()` returns `result.output`, not `result.object`. `generateObject` still exists but is deprecated.
- **shadcn v4**: Built on @base-ui/react. Collapsible, Button, etc. have different APIs than Radix-based shadcn v3. Check `components/ui/*.tsx` before assuming prop interfaces.
- **4 AI Elements files excluded from TypeScript** in tsconfig.json (plan, prompt-input, schema-display, voice-selector) due to @base-ui/react version incompatibility. These components are unused by the app.
- **Env vars**: Clerk keys and OIDC token must be set for all environments (Production, Preview, Development) in Vercel Dashboard. `vercel env pull` only gets Development vars.
- **Next.js 16**: All request APIs are async (`await cookies()`, `await headers()`). Middleware file is `proxy.ts`.
