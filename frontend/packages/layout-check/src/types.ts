/** Sizes by viewport width: each value holds from its width up. */
export type ByWidth = Record<number, number>;

/** What a site says about its layout. It is plain JSON: no code, no framework. */
export type Layout = {
  /** The vertical step, in px, that boxes and rules start and end on. */
  module: number;
  columns: {
    /** The element whose content box the columns divide. */
    container: string;
    count: ByWidth;
    gutter: ByWidth;
  };
  /** The only font sizes text may have, in px. */
  typeSizes: number[];
  /** Further sizes for some elements, such as code, by selector. */
  typeSizesIn?: Record<string, number[]>;
  /**
   * Elements whose text, or box if they draw one, starts on a column line,
   * each from a viewport width up.
   */
  onColumns: { selector: string; from: number }[];
  /**
   * Rows whose cells share one text baseline and never touch each other. From
   * the viewport width `centeredFrom` up, that text is also in the middle of
   * the row's height; leave it out for rows that stack their cells.
   * Below `baselineFrom` the cells only keep clear of each other.
   */
  rows: {
    row: string;
    cells: string[];
    baselineFrom?: number;
    centeredFrom?: number;
  }[];
  /** Text that may be cut short, because all of it can be read elsewhere. */
  mayCut: string[];
  /** Parts drawn by other rules: formulas, drawings, hidden text. */
  ignore: string[];
};

export type Finding = {
  rule:
    | "edge"
    | "column"
    | "baseline"
    | "center"
    | "overlap"
    | "type-size"
    | "cut"
    | "spill";
  element: string;
  detail: string;
};
