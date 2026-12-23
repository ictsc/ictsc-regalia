import { describe, expect, it } from "vitest";
import { renderMarkdown } from "./markdown";
import {
  drawingWidth,
  fieldForDrawing,
  fieldSize,
  fieldStyle,
  parseFigureField,
} from "./figure-field";

describe("figure fields", () => {
  it("reads columns x lines and rejects other widths", () => {
    expect(parseFigureField("6x12")).toEqual({ columns: 6, lines: 12 });
    expect(parseFigureField("5x12")).toBeUndefined();
    expect(parseFigureField("6x0")).toBeUndefined();
    expect(parseFigureField("6x49")).toBeUndefined();
    expect(parseFigureField("a diagram")).toBeUndefined();
  });

  it("sizes a field in 96px columns, 24px gutters and 32px lines", () => {
    expect(fieldSize({ columns: 6, lines: 12 })).toEqual({
      width: 696,
      height: 384,
    });
    expect(fieldStyle({ columns: 2, lines: 4 })).toBe(
      "--figure-columns: 2; --figure-ratio: 216 / 128",
    );
  });

  it("gives an undeclared diagram the narrowest field that holds it", () => {
    // 500px wide: six columns (696px), at its own size.
    expect(fieldForDrawing(500, 300, 12)).toEqual({ columns: 6, lines: 10 });
    // 450px wide fits four columns (456px).
    expect(fieldForDrawing(450, 256, 12)).toEqual({ columns: 4, lines: 8 });
    // Wider than the page: as many columns as there are, scaled down.
    expect(fieldForDrawing(3000, 600, 6)).toEqual({ columns: 6, lines: 5 });
    // Smaller than two columns: two columns.
    expect(fieldForDrawing(100, 100, 12)).toEqual({ columns: 2, lines: 4 });
  });

  it("draws a diagram at its own size unless its field is too low", () => {
    expect(drawingWidth({ columns: 6, lines: 9 }, 690, 170)).toBe(690);
    // 900px high in a 128px field.
    expect(drawingWidth({ columns: 2, lines: 4 }, 90, 900)).toBeCloseTo(12.8);
  });
});

describe("renderMarkdown fields", () => {
  it("sizes an image by the field in its title", async () => {
    const html = await renderMarkdown(
      '![network](/images/net.png "6x12") ![plain](/images/a.png "a title")',
    );
    expect(html).toContain('class="grid-figure"');
    expect(html).toContain('data-figure="6x12"');
    expect(html).toContain("--figure-ratio: 696 / 384");
    expect(html).not.toContain('title="6x12"');
    expect(html).toContain('title="a title"');
  });

  it("carries a mermaid block's field to its box", async () => {
    const html = await renderMarkdown(
      "```mermaid 4x8\ngraph LR; a-->b\n```\n\n```mermaid\ngraph LR; c-->d\n```",
      { mermaid: true },
    );
    expect(html).toContain('class="mermaid-diagram grid-figure"');
    expect(html).toContain('data-figure="4x8"');
    expect(html).toContain("--figure-ratio: 456 / 256");
    expect(html.match(/grid-figure/g)).toHaveLength(1);
  });

  it("drops a field that is not one", async () => {
    const html = await renderMarkdown(
      "```mermaid <img src=x>\ngraph LR; a-->b\n```",
      { mermaid: true },
    );
    expect(html).not.toContain("grid-figure");
    expect(html).not.toContain("<img");
  });
});
