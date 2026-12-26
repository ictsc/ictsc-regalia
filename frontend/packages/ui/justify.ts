// Ends the lines of a paragraph on the column's right edge (.is-justified,
// application.css). The browser spreads what a line lacks over its Japanese
// characters and spaces. A long path or URL that moves to the next line can
// leave so much to so few that the line falls apart, and CSS cannot tell, so
// a paragraph with such a line stays flush left.

/** A character or an inline object, in reading order. */
export type Item = {
  left: number;
  right: number;
  /** The browser may widen the space beside it: Japanese or a space. */
  stretches: boolean;
  space?: boolean;
  /** A line break the author wrote; the line before it is never spread. */
  breaks?: boolean;
};

/** The most a gap may grow, in em. */
export const maxStretch = 0.2;

/** The px each gap would grow by in the paragraph's most spread-out line. */
export function widestStretch(items: Item[], columnRight: number): number {
  const lines: Item[][] = [[]];
  const written = new Set<Item[]>();
  for (const item of items) {
    const line = lines.at(-1)!;
    if (item.breaks) {
      written.add(line);
      lines.push([]);
    } else if (line.length && item.left < line.at(-1)!.left) lines.push([item]);
    else line.push(item);
  }
  // The last line is not spread either.
  const spread = lines.slice(0, -1).filter((line) => !written.has(line));
  return Math.max(
    0,
    ...spread.map((line) => {
      const text = [...line];
      while (text.at(-1)?.space) text.pop();
      if (!text.length) return 0;
      const lacks = columnRight - text.at(-1)!.right;
      if (lacks < 1) return 0;
      const gaps = text.slice(0, -1).filter((item) => item.stretches).length;
      return gaps ? lacks / gaps : Infinity;
    }),
  );
}

const japanese = /[\u3000-\u30ff\u3400-\u9fff\uf900-\ufaff\uff00-\uffef]/;
const apart = "p, li, ul, ol, pre, table, blockquote";
const whole = ".katex, img, input, svg, button";

function itemsOf(block: Element): Item[] {
  const items: Item[] = [];
  const range = document.createRange();
  const visit = (parent: Node) => {
    for (const node of parent.childNodes) {
      if (node instanceof Text) {
        for (let index = 0; index < node.data.length; index++) {
          range.setStart(node, index);
          range.setEnd(node, index + 1);
          const { left, right, width } = range.getBoundingClientRect();
          if (!width) continue;
          const space = /\s/.test(node.data[index]!);
          const stretches = space || japanese.test(node.data[index]!);
          items.push({ left, right, stretches, space });
        }
      } else if (node instanceof Element && !node.matches(apart)) {
        const { left, right } = node.getBoundingClientRect();
        if (node.tagName === "BR")
          items.push({ left, right, stretches: false, breaks: true });
        else if (node.matches(whole))
          items.push({ left, right, stretches: false });
        else visit(node);
      }
    }
  };
  visit(block);
  return items;
}

export function justifyParagraphs(root: HTMLElement) {
  // Without layout, as in unit tests, there are no lines to measure.
  if (!("getBoundingClientRect" in Range.prototype)) return;
  const blocks = [...root.querySelectorAll<HTMLElement>("p, li")].filter(
    (block) => !block.closest("table, pre, .mermaid-diagram"),
  );
  // Measured flush left, and all before any is changed.
  for (const block of blocks) block.classList.remove("is-justified");
  const justified = blocks.filter((block) => {
    const style = getComputedStyle(block);
    const { right } = block.getBoundingClientRect();
    return (
      widestStretch(itemsOf(block), right) <=
      maxStretch * Number.parseFloat(style.fontSize)
    );
  });
  for (const block of justified) block.classList.add("is-justified");
}
