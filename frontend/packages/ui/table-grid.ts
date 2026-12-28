// Puts the columns of Markdown tables on the page's grid: each table column
// takes the fewest whole grid columns that hold its content, so every cell's
// text starts on a column line and the gutter separates the cells. A table
// that would have to break an address or squeeze its text to fit scrolls
// sideways instead.

/** The narrowest a column of running text gets: five characters. */
const readableWidth = 80;

export type Grid = {
  /** Width of one grid column. */
  column: number;
  gutter: number;
  /** Grid columns from the table's left edge to the container's right. */
  available: number;
};

/**
 * Grid columns each table column takes, from their content widths. When
 * they do not fit the columns left on the page, the widest give up columns
 * first, so the table fits and their text wraps instead. None goes below its
 * least width; a table that still does not fit is wider than the page.
 */
export function columnSpans(
  contentWidths: number[],
  grid: Grid,
  leastWidths: number[] = [],
): number[] {
  const step = grid.column + grid.gutter;
  const available = Math.max(1, grid.available);
  const spanOf = (width: number) =>
    Math.min(
      available,
      Math.max(1, Math.ceil((width + grid.gutter - 0.5) / step)),
    );
  const spans = contentWidths.map(spanOf);
  const least = spans.map((_, index) => spanOf(leastWidths[index] ?? 0));
  let total = spans.reduce((sum, span) => sum + span, 0);
  while (total > available) {
    // The widest column, and of equally wide ones the one with the most
    // text, which wraps most gracefully.
    let widest = -1;
    spans.forEach((span, index) => {
      if (span <= least[index]!) return;
      if (
        widest < 0 ||
        span > spans[widest]! ||
        (span === spans[widest]! &&
          contentWidths[index]! > contentWidths[widest]!)
      )
        widest = index;
    });
    if (widest < 0) break;
    spans[widest]! -= 1;
    total -= 1;
  }
  return spans;
}

/**
 * Track widths for the spans: a column and the gutter after it, except the
 * last, which ends on its column's edge so the rules end there too.
 */
export function trackWidths(spans: number[], grid: Grid): number[] {
  return spans.map(
    (span, index) =>
      span * grid.column +
      (index === spans.length - 1 ? span - 1 : span) * grid.gutter,
  );
}

/** The grid of the <main> around element, if element starts on a line. */
export function gridAt(element: HTMLElement): Grid | undefined {
  const container = element.closest("main");
  if (!container) return undefined;
  const style = getComputedStyle(container);
  const columns = Number.parseInt(style.getPropertyValue("--grid-columns"));
  const gutter = Number.parseFloat(style.getPropertyValue("--grid-gutter"));
  if (!columns || Number.isNaN(gutter)) return undefined;
  const box = container.getBoundingClientRect();
  const left = box.left + Number.parseFloat(style.paddingLeft);
  const width =
    box.width -
    Number.parseFloat(style.paddingLeft) -
    Number.parseFloat(style.paddingRight);
  const column = (width - (columns - 1) * gutter) / columns;
  const offset =
    (element.getBoundingClientRect().left - left) / (column + gutter);
  // Off the column lines (a dialog, an indented block): leave it be.
  if (column <= 0 || Math.abs(offset - Math.round(offset)) > 0.02)
    return undefined;
  // The columns the element itself spans, such as the six of the problem
  // text beside the answer, not all those to the page's right edge.
  const own = Math.floor(
    (element.getBoundingClientRect().width + gutter + 0.5) / (column + gutter),
  );
  return {
    column,
    gutter,
    available: Math.max(1, Math.min(columns - Math.round(offset), own)),
  };
}

function wrap(table: HTMLTableElement): HTMLElement {
  const parent = table.parentElement;
  if (parent?.classList.contains("markdown-table")) return parent;
  const wrapper = document.createElement("div");
  wrapper.className = "markdown-table";
  table.replaceWith(wrapper);
  wrapper.append(table);
  return wrapper;
}

export function fitTablesToGrid(root: HTMLElement) {
  for (const table of root.querySelectorAll<HTMLTableElement>("table")) {
    const wrapper = wrap(table);
    table.querySelector(":scope > colgroup.grid-columns")?.remove();
    table.classList.remove("is-on-grid");
    table.style.width = "";
    wrapper.removeAttribute("tabindex");
    const grid = gridAt(wrapper);
    const firstRow = table.rows[0];
    if (!grid || !firstRow) continue;
    table.classList.add("is-measured");
    const widthsAt = (width: string) => {
      table.style.width = width;
      return [...firstRow.cells].map((cell) => {
        const style = getComputedStyle(cell);
        return (
          cell.getBoundingClientRect().width -
          Number.parseFloat(style.paddingLeft) -
          Number.parseFloat(style.paddingRight)
        );
      });
    };
    // Without wrapping, and wrapped as far as whole words allow.
    const contentWidths = widthsAt("max-content");
    const leastWidths = widthsAt("min-content").map((width, index) =>
      Math.max(width, Math.min(contentWidths[index]!, readableWidth)),
    );
    table.classList.remove("is-measured");
    const tracks = trackWidths(
      columnSpans(contentWidths, grid, leastWidths),
      grid,
    );
    const colgroup = document.createElement("colgroup");
    colgroup.className = "grid-columns";
    for (const width of tracks) {
      const col = document.createElement("col");
      col.style.width = `${width}px`;
      colgroup.append(col);
    }
    table.prepend(colgroup);
    table.style.width = `${tracks.reduce((sum, width) => sum + width, 0)}px`;
    table.classList.add("is-on-grid");
    // Reachable by keyboard where there is something to scroll to.
    if (wrapper.scrollWidth > wrapper.clientWidth + 1) wrapper.tabIndex = 0;
  }
}
