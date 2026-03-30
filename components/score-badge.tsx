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
      <CollapsibleTrigger
        data-score-level={level}
        className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-sm font-medium transition-colors hover:opacity-80 ${levelStyles[level]}`}
      >
        <span>AI: </span>
        <span>{score}</span>
        <span className="text-xs opacity-70">{levelLabels[level]}</span>
        <span className="text-xs">{open ? "▲" : "▼"}</span>
      </CollapsibleTrigger>
      <CollapsibleContent className="mt-2 rounded-lg border bg-card p-3">
        <ScoreBreakdown patterns={patterns} />
      </CollapsibleContent>
    </Collapsible>
  );
}
