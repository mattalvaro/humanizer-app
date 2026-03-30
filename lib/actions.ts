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
