import { describe, expect, it } from "vitest";
import { baselineFill } from "./baseline";

describe("baselineFill", () => {
  it("fills a block down to the next text line", () => {
    expect(baselineFill(84, 32)).toBe(12);
    expect(baselineFill(99, 32)).toBe(29);
  });

  it("leaves whole lines alone, within half a pixel", () => {
    expect(baselineFill(96, 32)).toBe(0);
    expect(baselineFill(96.3, 32)).toBe(0);
    expect(baselineFill(95.7, 32)).toBe(0);
  });
});
