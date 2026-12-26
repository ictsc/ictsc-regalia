// Keeps a Markdown document on its text lines (--md-line, application.css).
// CSS makes paragraphs, headings, lists, rules and table rows whole lines;
// a code block, a formula, a drawing or a table with wrapped cells can be
// any height, so each top-level block gets --baseline-fill, the space down
// to the next line, and the text after it starts on a line again.

/** The space from height down to the next multiple of line. */
export function baselineFill(height: number, line: number): number {
  if (line <= 0) return 0;
  const rest = height % line;
  return rest < 0.5 || line - rest < 0.5 ? 0 : line - rest;
}

/**
 * A drawn diagram, or a paragraph that is one image and nothing else. Its
 * fill goes inside the block, above and below the figure (application.css),
 * so the rules around it stay on the grid.
 */
export function isFigure(block: Element): boolean {
  if (block.classList.contains("mermaid-diagram"))
    return block.classList.contains("is-rendered");
  return (
    block.tagName === "P" &&
    block.querySelectorAll("img").length === 1 &&
    !block.textContent?.trim()
  );
}

export function snapToBaseline(root: HTMLElement) {
  const line = Number.parseFloat(
    getComputedStyle(root).getPropertyValue("--md-line"),
  );
  if (!line) return;
  const blocks = [...root.children] as HTMLElement[];
  for (const block of blocks) {
    block.style.removeProperty("--baseline-fill");
    block.classList.toggle("is-figure", isFigure(block));
  }
  // Measure every block before changing any, so one layout serves them all.
  const heights = blocks.map((block) => block.getBoundingClientRect().height);
  blocks.forEach((block, index) => {
    const fill = baselineFill(heights[index]!, line);
    if (fill)
      block.style.setProperty("--baseline-fill", `${fill.toFixed(2)}px`);
  });
}
