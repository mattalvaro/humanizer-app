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
