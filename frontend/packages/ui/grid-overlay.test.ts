import { describe, expect, it } from "vitest";
import { gridOverlayFromQuery, isGridToggleKey } from "./grid-overlay";

describe("gridOverlayFromQuery", () => {
  it("turns the overlay on with ?grid or ?grid=1", () => {
    expect(gridOverlayFromQuery("?grid")).toBe(true);
    expect(gridOverlayFromQuery("?grid=1")).toBe(true);
  });

  it("turns the overlay off with ?grid=0", () => {
    expect(gridOverlayFromQuery("?grid=0")).toBe(false);
    expect(gridOverlayFromQuery("?answer=2&grid=false")).toBe(false);
  });

  it("leaves the stored choice alone without ?grid", () => {
    expect(gridOverlayFromQuery("?answer=2")).toBeUndefined();
  });
});

describe("isGridToggleKey", () => {
  const key = (overrides: Partial<Parameters<typeof isGridToggleKey>[0]>) => ({
    key: "G",
    shiftKey: true,
    ctrlKey: false,
    metaKey: false,
    altKey: false,
    target: null,
    ...overrides,
  });

  it("toggles on Shift+G", () => {
    expect(isGridToggleKey(key({}))).toBe(true);
  });

  it("ignores g, and G with another modifier", () => {
    expect(isGridToggleKey(key({ key: "g", shiftKey: false }))).toBe(false);
    expect(isGridToggleKey(key({ metaKey: true }))).toBe(false);
  });

  it("ignores Shift+G typed into a field", () => {
    const field = { closest: () => ({}) } as unknown as EventTarget;
    expect(isGridToggleKey(key({ target: field }))).toBe(false);
  });
});
