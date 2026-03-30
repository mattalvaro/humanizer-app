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

  // Manual groupBy for compatibility
  const grouped: Record<string, ScoreResult["patterns"]> = {};
  for (const p of patterns) {
    if (!grouped[p.category]) grouped[p.category] = [];
    grouped[p.category].push(p);
  }

  return (
    <div className="space-y-3">
      {Object.entries(grouped).map(([category, items]) => (
        <div key={category}>
          <p className="text-xs font-medium uppercase text-muted-foreground mb-1">
            {categoryLabels[category] ?? category}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {items.map((pattern, i) => (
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
