# Humanizer App — Design Spec

## Overview

A web application that takes AI-generated text, rewrites it to sound more natural and human, and provides AI detection scores before and after. General-purpose audience — students, content creators, professionals.

## Architecture

Single Next.js 16 app deployed on Vercel with three layers:

### Frontend

- Single-page stacked layout (input on top, results below)
- Built with shadcn/ui components + AI Elements for streamed text rendering
- Dark mode, Geist font, zinc/neutral tokens
- Responsive — works on desktop and mobile

### Backend

Two server-side operations, both using `anthropic/claude-sonnet-4.6` via AI Gateway:

**Score Text** — `generateText` + `Output.object()` for structured output

- System prompt encodes the humanizer detection criteria (AI writing patterns)
- Input: raw text
- Output: structured JSON with:
  - `score`: 0–100 (0 = fully human, 100 = clearly AI)
  - `patterns`: array of detected AI tells, each with category and description
- Categories: structural patterns, word choice, tone issues

**Humanize Text** — `streamText` for streaming output

- System prompt encodes the humanizer rewriting rules
- Input: raw text
- Output: streamed rewritten text
- After streaming completes, auto-triggers a score of the result

### Auth

- Clerk via Vercel Marketplace
- OAuth providers: Google, GitHub, email
- Unauthenticated users see landing page with sign-in prompt
- Authenticated users access the main humanizer interface

### AI Gateway

- OIDC authentication (auto-provisioned via `vercel env pull`)
- No direct Anthropic API key required
- Model: `anthropic/claude-sonnet-4.6`
- Billing through Vercel account

## User Flow

1. **Landing page** — hero section explaining the app, "Sign In" button
2. **Sign in** — Clerk OAuth (Google/GitHub) or email
3. **Main page** (stacked layout):
   - User pastes text into textarea
   - Clicks "Humanize"
   - Original text scored immediately → score badge appears above input
   - Humanized text streams in below, rendered with AI Elements `<MessageResponse>`
   - Once streaming completes, humanized text auto-scored → second score badge appears
4. **Copy button** — one-click copy of humanized result
5. **Reset** — clear both panels, start over

## UI Layout

Stacked layout, full-width:

```
┌─────────────────────────────────────────┐
│  Header: Logo + Sign Out                │
├─────────────────────────────────────────┤
│  Original Text                [AI: 87]  │
│  ┌───────────────────────────────────┐  │
│  │ Textarea (paste here)             │  │
│  │                                   │  │
│  └───────────────────────────────────┘  │
│           [ ✦ Humanize ]                │
│                                         │
│  Humanized Text               [AI: 12] │
│  ┌───────────────────────────────────┐  │
│  │ Streamed result (MessageResponse) │  │
│  │                                   │  │
│  └───────────────────────────────────┘  │
│        [ Copy ]  [ Reset ]              │
└─────────────────────────────────────────┘
```

### Score Badge

- Red gradient for high scores (70–100): clearly AI
- Yellow for mid scores (30–69): mixed signals
- Green for low scores (0–29): likely human
- Expandable — click to see pattern breakdown

### Pattern Breakdown (expandable)

Each detected pattern shown as a pill/tag grouped by category:

- **Structural**: "list-heavy formatting", "formulaic intro/conclusion"
- **Word Choice**: "delve", "landscape", "it's important to note"
- **Tone**: "uniformly formal", "hedging language", "excessive qualifiers"

## Tech Stack

| Layer | Choice |
|-------|--------|
| Framework | Next.js 16 (App Router) |
| UI | shadcn/ui + AI Elements + Geist font |
| Theme | Dark mode, zinc tokens |
| AI | Vercel AI SDK v6, AI Gateway (OIDC), `anthropic/claude-sonnet-4.6` |
| Auth | Clerk (Vercel Marketplace) |
| Streaming | `streamText` + `toUIMessageStreamResponse()` |
| Scoring | `generateText` + `Output.object()` |
| Deploy | Vercel |

## Scoring System Prompt

The scoring prompt is based on the humanizer skill's detection criteria. The LLM will:

1. Analyze the text for known AI writing patterns
2. Assign a 0–100 AI likelihood score
3. Return a structured breakdown of which patterns were detected
4. Use the same prompt for both original and humanized text (apples-to-apples comparison)

## Humanizer System Prompt

The humanizer prompt encodes rewriting rules from the humanizer skill:

1. Replace overused AI vocabulary with natural alternatives
2. Vary sentence length and structure
3. Remove formulaic transitions and hedging
4. Add natural imperfections (contractions, informal phrasing where appropriate)
5. Preserve the original meaning and key information

## Out of Scope

- No database — no usage history or saved rewrites
- No rate limiting beyond Clerk auth gating
- No multiple AI models or model picker
- No file upload — paste-only input
- No API endpoint for external consumers
- No usage analytics or dashboards
