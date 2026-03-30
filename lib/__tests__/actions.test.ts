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
