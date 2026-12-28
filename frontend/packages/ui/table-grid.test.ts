import { describe, expect, it } from "vitest";
import { columnSpans, trackWidths } from "./table-grid";

const grid = { column: 96, gutter: 24, available: 6 };

describe("columnSpans", () => {
  it("gives each table column the fewest grid columns that hold it", () => {
    // 96 fits one column; 97 needs two (two columns and their gutter: 216).
    expect(
      columnSpans([60, 96, 97, 216, 217], { ...grid, available: 12 }),
    ).toEqual([1, 1, 2, 2, 3]);
  });

  it("never takes more columns than are left", () => {
    expect(columnSpans([2000], grid)).toEqual([6]);
  });

  it("narrows the widest columns until the table fits", () => {
    // 1 + 2 + 2 + 5 columns would need 10 of the 6 left.
    expect(columnSpans([60, 150, 150, 560], grid)).toEqual([1, 2, 2, 1]);
    expect(columnSpans([60, 150, 400, 560], grid)).toEqual([1, 2, 2, 1]);
  });

  it("keeps every column at its least width, even if the table overflows", () => {
    const phone = { column: 74, gutter: 16, available: 4 };
    // The address needs two columns; the text gives up all but two.
    expect(columnSpans([60, 110, 700], phone, [60, 110, 80])).toEqual([
      1, 2, 2,
    ]);
    expect(columnSpans([60, 110, 700], phone, [60, 110, 60])).toEqual([
      1, 2, 1,
    ]);
  });
});

describe("trackWidths", () => {
  it("adds the following gutter to every column but the last", () => {
    expect(trackWidths([1, 2, 1], grid)).toEqual([120, 240, 96]);
  });
});
