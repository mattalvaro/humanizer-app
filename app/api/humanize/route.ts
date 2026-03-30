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
