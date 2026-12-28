import { describe, expect, it } from "vitest";
import { useProblemCooldown } from "./useProblemCooldown";

describe("useProblemCooldown", () => {
  const { remainingMinutes } = useProblemCooldown();
  const submitted = "2026-12-17T03:00:00Z";
  const next = "2026-12-17T03:20:00Z";

  it("counts down from the current time", () => {
    const now = Date.parse("2026-12-17T03:15:00Z");
    expect(remainingMinutes(next, now, submitted)).toBe(5);
  });

  it("does not exceed the interval when the clock is behind the answer", () => {
    const now = Date.parse("2026-12-17T00:00:00Z");
    expect(remainingMinutes(next, now, submitted)).toBe(20);
  });
});
