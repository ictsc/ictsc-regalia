import { expect, type Page } from "@playwright/test";
import { defineLayout, expectLayout } from "../../packages/layout-check/src";

/** The grid of styles.css, as the contestant and admin pages must show it. */
export const layout = defineLayout({
  module: 8,
  columns: {
    container: "main",
    count: { 0: 4, 761: 8, 1001: 12 },
    gutter: { 0: 16, 761: 24 },
  },
  typeSizes: [12, 16, 20, 32, 48],
  // Mono type looks larger than the text around it, so code is set smaller.
  // Headings in Markdown step down in em (application.css).
  typeSizesIn: {
    "code, pre": [14],
    ".markdown :is(h1, h2, h3, h4)": [24, 20, 18, 17],
  },
  onColumns: [
    { selector: "h1:not(.markdown h1)", from: 0 },
    {
      selector:
        ".problem-row > :is(.problem-id, .problem-category, .problem-title)",
      from: 0,
    },
    // On phones the score ends on the right margin instead.
    { selector: ".problem-row > .problem-score", from: 761 },
    {
      selector:
        ".ranking-row:not(.is-team) > :is(:first-child, .ranking-organization)",
      from: 761,
    },
    { selector: ".schedule-table :is(th, td)", from: 761 },
    { selector: ".deployment-list li > span", from: 761 },
    // The frame reaches into the gutters; what it holds does not.
    { selector: ".selected-answer h3", from: 0 },
    { selector: ".draft-conflict, .answer-no-attachments", from: 0 },
    { selector: ".markdown > :is(p, h2, h3)", from: 0 },
    { selector: ".markdown table.is-on-grid :is(th, td)", from: 0 },
  ],
  rows: [
    {
      row: "a.problem-row",
      cells: [
        ".problem-id b",
        ".problem-score-value b",
        ".problem-category",
        ".problem-title-text",
      ],
      centeredFrom: 761,
    },
    {
      row: ".ranking-row:not(.ranking-heading)",
      cells: [
        ".ranking-position",
        ".ranking-team > strong",
        ".ranking-organization",
        ".ranking-own-marker",
        ".ranking-score",
      ],
      // On phones the rank is beside the name, and the score beside the
      // organization under it.
      baselineFrom: 761,
      centeredFrom: 761,
    },
    {
      row: ".ranking-row:not(.ranking-heading)",
      cells: [".ranking-position", ".ranking-team > strong"],
    },
    {
      row: ".ranking-row:not(.ranking-heading)",
      cells: [".ranking-organization", ".ranking-score"],
    },
  ],
  mayCut: [".rail-title", ".problem-title-text"],
  ignore: ["svg", ".visually-hidden", ".katex"],
});

export async function expectOnGrid(page: Page, paths: string[]) {
  for (const path of paths) {
    await page.goto(path);
    await expect(page.locator("h1").first()).toBeAttached();
    await expectShownOnGrid(page, path);
  }
}

/** For a page that is already open, as `expectOnGrid` checks each path. */
export async function expectShownOnGrid(page: Page, label: string) {
  // Resized in place, so the page must also refit itself.
  for (const width of [1440, 1100, 900, 375]) {
    await page.setViewportSize({ width, height: 900 });
    // The sticky answer panel is on the page's grid only at the top.
    await page.evaluate(() => window.scrollTo(0, 0));
    await expectLayout(page, layout, `${label} (${width}px)`);
  }
}

/**
 * For a page whose text the reader has resized: it no longer spans whole
 * columns, so only the rest of the layout holds.
 */
export async function expectEdges(page: Page) {
  await expectLayout(page, { ...layout, onColumns: [] });
}
