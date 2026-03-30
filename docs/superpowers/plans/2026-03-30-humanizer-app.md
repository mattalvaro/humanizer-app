# Humanizer App Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a web app that rewrites AI-generated text to sound human, with before/after AI detection scoring.

**Architecture:** Next.js 16 App Router single-page app. Clerk auth gates access. Two AI operations via Vercel AI Gateway (OIDC): scoring (structured output) and humanizing (streaming). Stacked layout with dark mode shadcn/ui.

**Tech Stack:** Next.js 16, AI SDK v6, AI Gateway, Clerk, shadcn/ui, AI Elements, Vitest, Geist font

**Spec:** `docs/superpowers/specs/2026-03-30-humanizer-app-design.md`

---

## File Structure

```
app/
  layout.tsx                  Root layout (ClerkProvider, Geist fonts, dark theme)
  page.tsx                    Landing page (unauthenticated hero + sign-in CTA)
  sign-in/[[...sign-in]]/
    page.tsx                  Clerk sign-in page
  sign-up/[[...sign-up]]/
    page.tsx                  Clerk sign-up page
  dashboard/
    page.tsx                  Main humanizer interface (protected)
  api/
    humanize/
      route.ts                Streaming humanize endpoint
components/
  landing-hero.tsx            Landing page hero section
  humanizer.tsx               Main humanizer client component (textarea, button, results)
  score-badge.tsx             Color-coded AI score badge (expandable)
  score-breakdown.tsx         Pattern breakdown pills grouped by category
lib/
  prompts.ts                  System prompts for scoring and humanizing
  schemas.ts                  Zod schemas for score output
  actions.ts                  Server Actions (scoreText)
proxy.ts                      Clerk proxy middleware (Next.js 16)
next.config.ts
vitest.config.ts
```

---

## Prerequisites (Manual Steps)

Before starting tasks, the developer must:

1. **Install Node.js 24 LTS** if not already installed
2. **Upgrade Vercel CLI**: `npm i -g vercel@latest`
3. **Create Vercel project**: `vercel link` (or create in dashboard)
4. **Enable AI Gateway**: In Vercel Dashboard → project → AI Gateway → Enable
5. **Install Clerk**: In Vercel Dashboard → Marketplace → Clerk → Install → Connect to project
   - Note: `vercel integration add clerk` requires interactive terminal — do it manually
   - After install, set these env vars in Vercel Dashboard:
     - `NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in`
     - `NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up`
6. **Pull env vars**: `vercel env pull` (gets OIDC token + Clerk keys into `.env.local`)

---

### Task 1: Scaffold Next.js Project

**Files:**
- Create: `package.json`, `next.config.ts`, `tsconfig.json`, `tailwind.config.ts`, `app/layout.tsx`, `app/page.tsx`

- [ ] **Step 1: Create Next.js app**

```bash
cd "/Users/mattalvaro/Documents/Humanizer App"
npx create-next-app@latest . --typescript --tailwind --eslint --app --src-dir=false --import-alias="@/*" --turbopack
```

Accept defaults. This creates the base Next.js 16 project.

- [ ] **Step 2: Install core dependencies**

```bash
npm install ai @ai-sdk/react zod
```

- [ ] **Step 3: Install Clerk**

```bash
npm install @clerk/nextjs
```

- [ ] **Step 4: Initialize shadcn/ui**

```bash
npx shadcn@latest init -d
```

Select: New York style, Zinc color, CSS variables. This sets up `components/ui/`, `lib/utils.ts`, and CSS variables.

- [ ] **Step 5: Add shadcn components**

```bash
npx shadcn@latest add button card textarea badge collapsible
```

- [ ] **Step 6: Install AI Elements**

```bash
npx ai-elements@latest
```

This copies AI Elements components into `components/ai-elements/`.

- [ ] **Step 7: Install Vitest**

```bash
npm install -D vitest @vitejs/plugin-react jsdom @testing-library/react @testing-library/jest-dom
```

- [ ] **Step 8: Create vitest.config.ts**

```ts
// vitest.config.ts
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    setupFiles: [],
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "."),
    },
  },
});
```

- [ ] **Step 9: Add test script to package.json**

Add to the `"scripts"` section:

```json
"test": "vitest run",
"test:watch": "vitest"
```

- [ ] **Step 10: Update next.config.ts for AI SDK**

Replace `next.config.ts` with:

```ts
// next.config.ts
import type { NextConfig } from "next";

const nextConfig: NextConfig = {};

export default nextConfig;
```

- [ ] **Step 11: Verify project builds**

```bash
npm run build
```

Expected: Build succeeds with no errors.

- [ ] **Step 12: Add .env*.local to .gitignore**

Verify `.gitignore` contains `.env*.local`. If not, add it.

- [ ] **Step 13: Add .superpowers to .gitignore**

Append to `.gitignore`:

```
.superpowers/
```

- [ ] **Step 14: Initialize git and commit**

```bash
git init
git add .
git commit -m "chore: scaffold Next.js 16 project with shadcn/ui, AI SDK, Clerk, Vitest"
```

---

### Task 2: System Prompts and Schemas

**Files:**
- Create: `lib/prompts.ts`, `lib/schemas.ts`
- Test: `lib/__tests__/schemas.test.ts`

- [ ] **Step 1: Write the failing test for score schema**

Create `lib/__tests__/schemas.test.ts`:

```ts
import { describe, it, expect } from "vitest";
import { scoreSchema } from "@/lib/schemas";

describe("scoreSchema", () => {
  it("validates a correct score response", () => {
    const valid = {
      score: 85,
      patterns: [
        { category: "word-choice", description: 'Uses "delve" and "landscape"' },
        { category: "structural", description: "Formulaic intro/conclusion pattern" },
        { category: "tone", description: "Uniformly formal with excessive hedging" },
      ],
    };
    const result = scoreSchema.safeParse(valid);
    expect(result.success).toBe(true);
  });

  it("rejects score outside 0-100", () => {
    const invalid = { score: 150, patterns: [] };
    const result = scoreSchema.safeParse(invalid);
    expect(result.success).toBe(false);
  });

  it("rejects invalid category", () => {
    const invalid = {
      score: 50,
      patterns: [{ category: "invalid", description: "test" }],
    };
    const result = scoreSchema.safeParse(invalid);
    expect(result.success).toBe(false);
  });

  it("accepts empty patterns array", () => {
    const valid = { score: 5, patterns: [] };
    const result = scoreSchema.safeParse(valid);
    expect(result.success).toBe(true);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npx vitest run lib/__tests__/schemas.test.ts
```

Expected: FAIL — `Cannot find module '@/lib/schemas'`

- [ ] **Step 3: Create schemas.ts**

Create `lib/schemas.ts`:

```ts
import { z } from "zod";

export const scoreSchema = z.object({
  score: z.number().int().min(0).max(100),
  patterns: z.array(
    z.object({
      category: z.enum(["content", "language", "style", "communication", "filler"]),
      description: z.string(),
    })
  ),
});

export type ScoreResult = z.infer<typeof scoreSchema>;
```

- [ ] **Step 4: Run test to verify it passes**

```bash
npx vitest run lib/__tests__/schemas.test.ts
```

Expected: FAIL — tests use `"word-choice"`, `"structural"`, `"tone"` but schema uses `"content"`, `"language"`, `"style"`, `"communication"`, `"filler"`. Update the test to match the schema categories (which align with the humanizer skill's 5 category groups).

Update `lib/__tests__/schemas.test.ts` — change the valid test case:

```ts
  it("validates a correct score response", () => {
    const valid = {
      score: 85,
      patterns: [
        { category: "language", description: 'Uses "delve" and "landscape"' },
        { category: "content", description: "Formulaic intro/conclusion pattern" },
        { category: "filler", description: "Excessive hedging throughout" },
      ],
    };
    const result = scoreSchema.safeParse(valid);
    expect(result.success).toBe(true);
  });
```

And update the invalid category test to use a category not in the enum:

```ts
  it("rejects invalid category", () => {
    const invalid = {
      score: 50,
      patterns: [{ category: "invalid", description: "test" }],
    };
    const result = scoreSchema.safeParse(invalid);
    expect(result.success).toBe(false);
  });
```

Run again:

```bash
npx vitest run lib/__tests__/schemas.test.ts
```

Expected: All 4 tests PASS.

- [ ] **Step 5: Create prompts.ts**

Create `lib/prompts.ts`:

```ts
export const SCORE_SYSTEM_PROMPT = `You are an AI writing detector. Analyze the provided text for signs of AI-generated writing.

Score the text from 0 to 100:
- 0 = clearly human-written, no AI patterns detected
- 100 = clearly AI-generated, many strong AI patterns

Check for these 25 patterns across 5 categories:

**CONTENT PATTERNS:**
1. Undue emphasis on significance — "pivotal," "testament," "crucial," "evolving landscape," "marks a shift"
2. Notability name-dropping — vague media credits like "cited in NYT, BBC, FT"
3. Superficial -ing analyses — overuse of "highlighting," "underscoring," "symbolizing," "reflecting"
4. Promotional language — "nestled," "breathtaking," "vibrant," "rich," "profound," "stunning," "must-visit"
5. Vague attributions — "Industry reports," "Experts argue," "Observers have cited"
6. Formulaic challenges sections — "Despite challenges" followed by "continues to thrive"

**LANGUAGE & GRAMMAR PATTERNS:**
7. AI vocabulary — "Additionally," "delve," "foster," "garner," "intricate," "landscape," "pivotal," "showcase," "tapestry," "testament," "underscore," "vibrant"
8. Copula avoidance — replacing "is/are" with "serves as," "stands as," "represents," "boasts," "features"
9. Negative parallelisms — "Not only...but," "It's not just about...it's"
10. Rule of three overuse — forcing ideas into artificial triplets
11. Elegant variation — excessive synonym cycling for the same concept
12. False ranges — meaningless "from X to Y" constructions

**STYLE PATTERNS:**
13. Em dash overuse — excessive em dashes instead of commas or periods
14. Boldface overuse — mechanical emphasis of phrases
15. Inline-header vertical lists — bolded headers with colons followed by descriptions
16. Title case headings — all main words capitalized instead of sentence case
17. Decorative emojis in headings or bullets
18. Curly quotation marks

**COMMUNICATION PATTERNS:**
19. Chatbot artifacts — "I hope this helps," "Of course!," "Certainly!," "Would you like..."
20. Knowledge-cutoff disclaimers — "as of [date]," "Up to my last training update"
21. Sycophantic tone — "Great question!," "You're absolutely right!"

**FILLER & HEDGING:**
22. Filler phrases — "In order to," "Due to the fact that," "At this point in time"
23. Excessive hedging — "could potentially possibly," "might have some effect"
24. Generic positive conclusions — "The future looks bright," "Exciting times lie ahead"
25. Hyphenated word pair overuse — "cross-functional," "data-driven," "high-quality," "end-to-end"

Return your analysis as structured JSON matching the required schema. List only patterns you actually detect — do not fabricate patterns that aren't present. Be calibrated: human writing can sometimes use these patterns too, so weigh frequency and combination.`;

export const HUMANIZE_SYSTEM_PROMPT = `You are a writing editor who removes signs of AI-generated text. Your job is to rewrite the provided text so it reads as naturally human-written while preserving the original meaning and key information.

Apply these rewriting rules:

**Vocabulary:**
- Replace AI-favorite words: "delve" → "look into/explore", "landscape" → drop it or be specific, "tapestry" → remove, "pivotal" → "important/key", "foster" → "build/encourage", "garner" → "get/earn", "intricate" → "complex/detailed", "showcase" → "show", "testament" → remove or rephrase, "underscore" → "show/highlight", "vibrant" → be specific about what makes it lively
- Remove "Additionally," "Furthermore," "Moreover" — just start the next sentence
- Remove hedging: "It's important to note that" → just state the thing

**Structure:**
- Break formulaic intro/body/conclusion patterns — start with the interesting part
- Vary sentence length dramatically: follow a long sentence with a short punchy one
- Remove list-heavy formatting — convert bullet points to flowing prose where appropriate
- Break the rule of three — use two items or four, not always three

**Tone:**
- Use contractions: "do not" → "don't", "it is" → "it's"
- Drop the uniformly formal register — mix in conversational phrasing
- Remove sycophantic and chatbot phrases entirely
- Remove promotional superlatives ("breathtaking," "stunning," "must-visit")
- Be direct: remove "In order to" → "To", "Due to the fact that" → "Because"

**Voice:**
- Use active voice over passive where it sounds natural
- Remove copula avoidance: "serves as" → "is", "stands as" → "is"
- Remove negative parallelisms ("Not only...but also") — rephrase directly
- Remove elegant variation — pick one term for a concept and stick with it

**Humanity:**
- Let some natural imperfection in: an aside, a parenthetical, a slightly informal phrase
- Don't overcorrect — the goal is natural, not artificially casual
- Preserve technical accuracy and all factual content
- Keep the same approximate length — don't pad or dramatically shorten

Output ONLY the rewritten text. No commentary, no explanation, no "Here's the rewritten version:" prefix.`;
```

- [ ] **Step 6: Commit**

```bash
git add lib/schemas.ts lib/prompts.ts lib/__tests__/schemas.test.ts
git commit -m "feat: add AI scoring schema and system prompts for scoring and humanizing"
```

---

### Task 3: Score Server Action

**Files:**
- Create: `lib/actions.ts`
- Test: `lib/__tests__/actions.test.ts`

- [ ] **Step 1: Write the failing test**

Create `lib/__tests__/actions.test.ts`:

```ts
import { describe, it, expect, vi } from "vitest";

// Mock the ai module before importing
vi.mock("ai", () => ({
  generateText: vi.fn(),
  Output: {
    object: vi.fn(({ schema }: { schema: unknown }) => ({ schema, type: "object" })),
  },
}));

import { generateText } from "ai";
import { scoreText } from "@/lib/actions";
import type { ScoreResult } from "@/lib/schemas";

const mockGenerateText = vi.mocked(generateText);

describe("scoreText", () => {
  it("returns a valid score result for AI-heavy text", async () => {
    const mockResult: ScoreResult = {
      score: 82,
      patterns: [
        { category: "language", description: 'Uses "delve" and "landscape"' },
        { category: "filler", description: "Multiple filler phrases detected" },
      ],
    };

    mockGenerateText.mockResolvedValueOnce({
      object: mockResult,
    } as never);

    const result = await scoreText("This text delves into the landscape of AI.");
    expect(result.score).toBe(82);
    expect(result.patterns).toHaveLength(2);
    expect(result.patterns[0].category).toBe("language");
  });

  it("rejects empty text", async () => {
    await expect(scoreText("")).rejects.toThrow("Text is required");
  });

  it("rejects whitespace-only text", async () => {
    await expect(scoreText("   ")).rejects.toThrow("Text is required");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npx vitest run lib/__tests__/actions.test.ts
```

Expected: FAIL — `Cannot find module '@/lib/actions'`

- [ ] **Step 3: Implement scoreText**

Create `lib/actions.ts`:

```ts
"use server";

import { generateText, Output } from "ai";
import { scoreSchema, type ScoreResult } from "@/lib/schemas";
import { SCORE_SYSTEM_PROMPT } from "@/lib/prompts";

export async function scoreText(text: string): Promise<ScoreResult> {
  if (!text.trim()) {
    throw new Error("Text is required");
  }

  const { object } = await generateText({
    model: "anthropic/claude-sonnet-4.6",
    system: SCORE_SYSTEM_PROMPT,
    prompt: `Analyze the following text for AI writing patterns:\n\n${text}`,
    output: Output.object({ schema: scoreSchema }),
  });

  return object;
}
```

- [ ] **Step 4: Run test to verify it passes**

```bash
npx vitest run lib/__tests__/actions.test.ts
```

Expected: All 3 tests PASS.

- [ ] **Step 5: Commit**

```bash
git add lib/actions.ts lib/__tests__/actions.test.ts
git commit -m "feat: add scoreText server action with structured output"
```

---

### Task 4: Humanize Streaming Route Handler

**Files:**
- Create: `app/api/humanize/route.ts`

- [ ] **Step 1: Create the streaming route handler**

Create `app/api/humanize/route.ts`:

```ts
import { streamText } from "ai";
import { HUMANIZE_SYSTEM_PROMPT } from "@/lib/prompts";

export async function POST(req: Request) {
  const { text } = await req.json();

  if (!text || !text.trim()) {
    return new Response("Text is required", { status: 400 });
  }

  const result = streamText({
    model: "anthropic/claude-sonnet-4.6",
    system: HUMANIZE_SYSTEM_PROMPT,
    prompt: `Rewrite the following text to remove AI writing patterns:\n\n${text}`,
  });

  return result.toTextStreamResponse();
}
```

- [ ] **Step 2: Verify build**

```bash
npm run build
```

Expected: Build succeeds.

- [ ] **Step 3: Commit**

```bash
git add app/api/humanize/route.ts
git commit -m "feat: add streaming humanize route handler"
```

---

### Task 5: Clerk Auth and Proxy

**Files:**
- Create: `proxy.ts`, `app/sign-in/[[...sign-in]]/page.tsx`, `app/sign-up/[[...sign-up]]/page.tsx`
- Modify: `app/layout.tsx`

**Prerequisite:** Clerk must be installed via Vercel Marketplace and `vercel env pull` must have been run (see Prerequisites section).

- [ ] **Step 1: Create proxy.ts**

Create `proxy.ts` at the project root (same level as `app/`):

```ts
import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

const isProtectedRoute = createRouteMatcher(["/dashboard(.*)"]);

export default clerkMiddleware(async (auth, req) => {
  if (isProtectedRoute(req)) {
    await auth.protect();
  }
});

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
```

- [ ] **Step 2: Create sign-in page**

Create `app/sign-in/[[...sign-in]]/page.tsx`:

```tsx
import { SignIn } from "@clerk/nextjs";

export default function SignInPage() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <SignIn />
    </div>
  );
}
```

- [ ] **Step 3: Create sign-up page**

Create `app/sign-up/[[...sign-up]]/page.tsx`:

```tsx
import { SignUp } from "@clerk/nextjs";

export default function SignUpPage() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <SignUp />
    </div>
  );
}
```

- [ ] **Step 4: Update root layout with ClerkProvider**

Replace `app/layout.tsx`:

```tsx
import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import { dark } from "@clerk/themes";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";

export const metadata: Metadata = {
  title: "Humanizer",
  description: "Remove AI patterns from your writing",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ClerkProvider appearance={{ baseTheme: dark }}>
      <html lang="en" className="dark">
        <body
          className={`${GeistSans.variable} ${GeistMono.variable} font-sans antialiased`}
        >
          {children}
        </body>
      </html>
    </ClerkProvider>
  );
}
```

- [ ] **Step 5: Install Geist font**

```bash
npm install geist
```

- [ ] **Step 6: Verify build**

```bash
npm run build
```

Expected: Build succeeds. (Clerk env vars needed at runtime, not build time.)

- [ ] **Step 7: Commit**

```bash
git add proxy.ts app/sign-in app/sign-up app/layout.tsx
git commit -m "feat: add Clerk auth with proxy, sign-in/sign-up pages, dark theme"
```

---

### Task 6: Landing Page

**Files:**
- Create: `components/landing-hero.tsx`
- Modify: `app/page.tsx`

- [ ] **Step 1: Create landing hero component**

Create `components/landing-hero.tsx`:

```tsx
import Link from "next/link";
import { Button } from "@/components/ui/button";

export function LandingHero() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4">
      <div className="max-w-2xl text-center">
        <h1 className="text-5xl font-bold tracking-tight">Humanizer</h1>
        <p className="mt-4 text-lg text-muted-foreground">
          Paste AI-generated text, get natural-sounding writing back. See your
          AI detection score drop in real time.
        </p>
        <div className="mt-8 flex gap-4 justify-center">
          <Button asChild size="lg">
            <Link href="/sign-in">Sign In</Link>
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link href="/sign-up">Get Started</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Update app/page.tsx**

Replace `app/page.tsx`:

```tsx
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { LandingHero } from "@/components/landing-hero";

export default async function Home() {
  const { userId } = await auth();

  if (userId) {
    redirect("/dashboard");
  }

  return <LandingHero />;
}
```

- [ ] **Step 3: Verify build**

```bash
npm run build
```

Expected: Build succeeds.

- [ ] **Step 4: Commit**

```bash
git add components/landing-hero.tsx app/page.tsx
git commit -m "feat: add landing page with auth redirect"
```

---

### Task 7: Score Badge Component

**Files:**
- Create: `components/score-badge.tsx`, `components/score-breakdown.tsx`
- Test: `components/__tests__/score-badge.test.tsx`

- [ ] **Step 1: Write the failing test**

Create `components/__tests__/score-badge.test.tsx`:

```tsx
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { ScoreBadge } from "@/components/score-badge";

describe("ScoreBadge", () => {
  it("shows score value", () => {
    render(<ScoreBadge score={85} patterns={[]} />);
    expect(screen.getByText("85")).toBeDefined();
  });

  it("applies red styling for high scores", () => {
    const { container } = render(<ScoreBadge score={85} patterns={[]} />);
    const badge = container.querySelector("[data-score-level]");
    expect(badge?.getAttribute("data-score-level")).toBe("high");
  });

  it("applies yellow styling for mid scores", () => {
    const { container } = render(<ScoreBadge score={50} patterns={[]} />);
    const badge = container.querySelector("[data-score-level]");
    expect(badge?.getAttribute("data-score-level")).toBe("mid");
  });

  it("applies green styling for low scores", () => {
    const { container } = render(<ScoreBadge score={15} patterns={[]} />);
    const badge = container.querySelector("[data-score-level]");
    expect(badge?.getAttribute("data-score-level")).toBe("low");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npx vitest run components/__tests__/score-badge.test.tsx
```

Expected: FAIL — `Cannot find module '@/components/score-badge'`

- [ ] **Step 3: Create score-breakdown.tsx**

Create `components/score-breakdown.tsx`:

```tsx
import { Badge } from "@/components/ui/badge";
import type { ScoreResult } from "@/lib/schemas";

const categoryLabels: Record<string, string> = {
  content: "Content",
  language: "Language",
  style: "Style",
  communication: "Communication",
  filler: "Filler & Hedging",
};

export function ScoreBreakdown({ patterns }: { patterns: ScoreResult["patterns"] }) {
  if (patterns.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">No AI patterns detected.</p>
    );
  }

  const grouped = Object.groupBy(patterns, (p) => p.category);

  return (
    <div className="space-y-3">
      {Object.entries(grouped).map(([category, items]) => (
        <div key={category}>
          <p className="text-xs font-medium uppercase text-muted-foreground mb-1">
            {categoryLabels[category] ?? category}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {items?.map((pattern, i) => (
              <Badge key={i} variant="secondary" className="text-xs">
                {pattern.description}
              </Badge>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
```

- [ ] **Step 4: Create score-badge.tsx**

Create `components/score-badge.tsx`:

```tsx
"use client";

import { useState } from "react";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { ScoreBreakdown } from "@/components/score-breakdown";
import type { ScoreResult } from "@/lib/schemas";

function getScoreLevel(score: number): "low" | "mid" | "high" {
  if (score >= 70) return "high";
  if (score >= 30) return "mid";
  return "low";
}

const levelStyles = {
  high: "bg-red-500/20 text-red-400 border-red-500/30",
  mid: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
  low: "bg-green-500/20 text-green-400 border-green-500/30",
};

const levelLabels = {
  high: "Clearly AI",
  mid: "Mixed Signals",
  low: "Likely Human",
};

export function ScoreBadge({ score, patterns }: ScoreResult) {
  const [open, setOpen] = useState(false);
  const level = getScoreLevel(score);

  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <CollapsibleTrigger asChild>
        <button
          data-score-level={level}
          className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-sm font-medium transition-colors hover:opacity-80 ${levelStyles[level]}`}
        >
          <span>AI: </span>
          <span>{score}</span>
          <span className="text-xs opacity-70">{levelLabels[level]}</span>
          <span className="text-xs">{open ? "▲" : "▼"}</span>
        </button>
      </CollapsibleTrigger>
      <CollapsibleContent className="mt-2 rounded-lg border bg-card p-3">
        <ScoreBreakdown patterns={patterns} />
      </CollapsibleContent>
    </Collapsible>
  );
}
```

- [ ] **Step 5: Add test setup for jsdom**

Create `lib/test-setup.ts`:

```ts
import "@testing-library/jest-dom/vitest";
```

Update `vitest.config.ts` setupFiles:

```ts
setupFiles: ["./lib/test-setup.ts"],
```

- [ ] **Step 6: Run tests**

```bash
npx vitest run components/__tests__/score-badge.test.tsx
```

Expected: All 4 tests PASS.

- [ ] **Step 7: Commit**

```bash
git add components/score-badge.tsx components/score-breakdown.tsx components/__tests__/score-badge.test.tsx lib/test-setup.ts vitest.config.ts
git commit -m "feat: add ScoreBadge component with color coding and expandable breakdown"
```

---

### Task 8: Main Humanizer Page

**Files:**
- Create: `components/humanizer.tsx`, `app/dashboard/page.tsx`

- [ ] **Step 1: Create the main humanizer client component**

Create `components/humanizer.tsx`:

```tsx
"use client";

import { useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScoreBadge } from "@/components/score-badge";
import { MessageResponse } from "@/components/ai-elements/message";
import { scoreText } from "@/lib/actions";
import type { ScoreResult } from "@/lib/schemas";

export function Humanizer() {
  const [inputText, setInputText] = useState("");
  const [originalScore, setOriginalScore] = useState<ScoreResult | null>(null);
  const [humanizedText, setHumanizedText] = useState("");
  const [humanizedScore, setHumanizedScore] = useState<ScoreResult | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);

  const handleHumanize = useCallback(async () => {
    if (!inputText.trim() || isProcessing) return;

    setIsProcessing(true);
    setHumanizedText("");
    setHumanizedScore(null);
    setOriginalScore(null);

    try {
      // Step 1: Score the original text
      const origScore = await scoreText(inputText);
      setOriginalScore(origScore);

      // Step 2: Stream the humanized text
      setIsStreaming(true);
      const response = await fetch("/api/humanize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: inputText }),
      });

      if (!response.ok) throw new Error("Humanize request failed");

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let fullText = "";

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          const chunk = decoder.decode(value, { stream: true });
          fullText += chunk;
          setHumanizedText(fullText);
        }
      }
      setIsStreaming(false);

      // Step 3: Score the humanized text
      if (fullText.trim()) {
        const newScore = await scoreText(fullText);
        setHumanizedScore(newScore);
      }
    } catch (error) {
      console.error("Humanize error:", error);
    } finally {
      setIsProcessing(false);
      setIsStreaming(false);
    }
  }, [inputText, isProcessing]);

  const handleReset = useCallback(() => {
    setInputText("");
    setOriginalScore(null);
    setHumanizedText("");
    setHumanizedScore(null);
  }, []);

  const handleCopy = useCallback(async () => {
    if (humanizedText) {
      await navigator.clipboard.writeText(humanizedText);
    }
  }, [humanizedText]);

  return (
    <div className="space-y-6">
      {/* Original Text Section */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
          <CardTitle className="text-lg">Original Text</CardTitle>
          {originalScore && <ScoreBadge {...originalScore} />}
        </CardHeader>
        <CardContent>
          <Textarea
            placeholder="Paste your AI-generated text here..."
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            className="min-h-[200px] resize-y font-mono text-sm"
            disabled={isProcessing}
          />
        </CardContent>
      </Card>

      {/* Humanize Button */}
      <div className="flex justify-center">
        <Button
          size="lg"
          onClick={handleHumanize}
          disabled={!inputText.trim() || isProcessing}
        >
          {isProcessing ? "Processing..." : "Humanize"}
        </Button>
      </div>

      {/* Humanized Text Section */}
      {(humanizedText || isStreaming) && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <CardTitle className="text-lg">Humanized Text</CardTitle>
            {humanizedScore && <ScoreBadge {...humanizedScore} />}
            {isStreaming && !humanizedScore && (
              <span className="text-sm text-muted-foreground animate-pulse">
                Streaming...
              </span>
            )}
          </CardHeader>
          <CardContent>
            <div className="rounded-md border bg-muted/50 p-4 min-h-[200px]">
              <MessageResponse content={humanizedText} />
            </div>
            <div className="mt-4 flex gap-3">
              <Button variant="outline" size="sm" onClick={handleCopy}>
                Copy
              </Button>
              <Button variant="ghost" size="sm" onClick={handleReset}>
                Reset
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Create dashboard page**

Create `app/dashboard/page.tsx`:

```tsx
import { UserButton } from "@clerk/nextjs";
import { Humanizer } from "@/components/humanizer";

export default function DashboardPage() {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
          <h1 className="text-xl font-bold">Humanizer</h1>
          <UserButton />
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-8">
        <Humanizer />
      </main>
    </div>
  );
}
```

- [ ] **Step 3: Verify build**

```bash
npm run build
```

Expected: Build succeeds.

- [ ] **Step 4: Commit**

```bash
git add components/humanizer.tsx app/dashboard/page.tsx
git commit -m "feat: add main humanizer interface with streaming and scoring"
```

---

### Task 9: Integration Test and Deploy

**Files:**
- Modify: `package.json` (if needed)

- [ ] **Step 1: Run all tests**

```bash
npm test
```

Expected: All tests pass.

- [ ] **Step 2: Run dev server and manually verify**

```bash
npm run dev
```

Verify:
1. `http://localhost:3000` shows landing page (if not signed in)
2. Sign-in flow works via Clerk
3. `/dashboard` shows the humanizer interface
4. Pasting text and clicking "Humanize" scores the original, streams the rewrite, then scores the result
5. Copy and Reset buttons work
6. Score badges show correct colors (red/yellow/green) and expand to show pattern breakdown

- [ ] **Step 3: Verify build for production**

```bash
npm run build
```

Expected: Build succeeds with no errors or warnings.

- [ ] **Step 4: Commit any fixes from manual testing**

```bash
git add -A
git commit -m "fix: address issues found during integration testing"
```

(Skip this step if no fixes were needed.)

- [ ] **Step 5: Deploy to Vercel**

```bash
vercel deploy
```

Test the preview URL. Then promote to production:

```bash
vercel --prod
```

- [ ] **Step 6: Final commit**

```bash
git add -A
git commit -m "chore: ready for production deploy"
```
