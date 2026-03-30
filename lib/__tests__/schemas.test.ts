import { describe, it, expect } from "vitest";
import { scoreSchema } from "@/lib/schemas";

describe("scoreSchema", () => {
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
