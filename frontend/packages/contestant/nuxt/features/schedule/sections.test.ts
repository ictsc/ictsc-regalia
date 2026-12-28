import { describe, expect, it } from "vitest";
import { contestParts, partName } from "./sections";

const entry = (name: string, startAt: string, endAt: string) => ({
  name,
  startAt: `2026-09-${startAt}:00+09:00`,
  endAt: `2026-09-${endAt}:00+09:00`,
});
const am = entry("day1-am", "26T10:55", "26T13:00");
const pm = entry("day1-pm", "26T14:00", "26T17:00");
const second = entry("day2", "27T10:00", "27T15:00");
const both = entry("both", "26T10:55", "27T15:00");

describe("sections", () => {
  it("does not take a section that spans others for a part", () => {
    expect(contestParts([both, second, pm, am])).toEqual([am, pm, second]);
  });

  it("names the parts of a day by how many there are", () => {
    expect(partName(am, [am, pm])).toBe("前半");
    expect(partName(pm, [am, pm])).toBe("後半");
    expect(partName(second, [am, pm, second])).toBe("");
    const evening = entry("day1-night", "26T18:00", "26T20:00");
    expect(partName(evening, [am, pm, evening])).toBe("第3部");
  });
});
