import { describe, expect, it } from "vitest";
import { widestStretch, type Item } from "./justify";

/** Lays text out from the left: Japanese 16px wide, the rest 8px. */
function line(text: string): Item[] {
  let x = 0;
  return [...text].map((c) => {
    if (c === "\n")
      return { left: x, right: x, stretches: false, breaks: true };
    const wide = c > "\u3000";
    const left = x;
    x += wide ? 16 : 8;
    return { left, right: x, stretches: wide || c === " ", space: c === " " };
  });
}

describe("widestStretch", () => {
  it("spreads what a line lacks over its gaps", () => {
    const items = [...line("あいうえおか"), ...line("き")];
    expect(widestStretch(items, 96)).toBe(0);
    expect(widestStretch(items, 106)).toBe(2);
  });

  it("does not count the last line, nor one the author broke", () => {
    expect(widestStretch(line("あ"), 320)).toBe(0);
    const items = [...line("あ\n"), ...line("い")];
    expect(widestStretch(items, 320)).toBe(0);
  });

  it("reports a line with little to spread the space over", () => {
    const next = line("https://example.com/");
    expect(widestStretch([...line("詳しくは"), ...next], 124)).toBe(20);
    expect(widestStretch([...line("path"), ...next], 124)).toBe(Infinity);
  });

  it("ignores the space a line ends on", () => {
    expect(widestStretch([...line("あい "), ...line("う")], 34)).toBe(2);
  });
});
