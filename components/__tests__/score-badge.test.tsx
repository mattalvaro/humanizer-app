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
