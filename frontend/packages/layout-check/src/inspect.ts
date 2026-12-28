import type { ByWidth, Finding, Layout } from "./types";

/**
 * Runs in the page. It only reads the rendered document, so it does not
 * matter what built it. Playwright sends the function's source, so it must
 * not use anything from outside its own body.
 */
export function inspectInPage(layout: Layout): Finding[] {
  const found = new Map<string, Finding>();
  const ignored = layout.ignore.join(",") || ":not(*)";
  const name = (element: Element) => {
    const classes = [...element.classList].map((item) => `.${item}`).join("");
    return element.tagName.toLowerCase() + classes;
  };
  const report = (rule: Finding["rule"], element: Element, detail: string) => {
    const finding = { rule, element: name(element), detail };
    found.set(JSON.stringify(finding), finding);
  };
  const at = (sizes: ByWidth) => {
    const from = Object.keys(sizes)
      .map(Number)
      .filter((width) => width <= window.innerWidth);
    return sizes[Math.max(...from)]!;
  };
  const visible = (element: Element) =>
    !element.closest(ignored) &&
    element.checkVisibility({ visibilityProperty: true });
  const textRects = (element: Node) => {
    const range = document.createRange();
    range.selectNodeContents(element);
    return [...range.getClientRects()].filter((rect) => rect.width > 0);
  };

  // Boxes and rules: every edge one can see is on the module.
  const clear = (color: string) =>
    color === "transparent" || /^rgba\(.*, 0\)$/.test(color);
  const paper = getComputedStyle(document.body).backgroundColor;
  const offModule = (y: number) => {
    const rest =
      (((y + window.scrollY) % layout.module) + layout.module) % layout.module;
    return Math.min(rest, layout.module - rest) >= 0.3;
  };
  /** Where thin horizontal gradient layers, used as rules, end. */
  const gradientRules = (style: CSSStyleDeclaration, box: DOMRect) => {
    if (!style.backgroundImage.includes("gradient")) return [];
    const positions = style.backgroundPositionY.split(/,\s*/);
    return style.backgroundSize.split(/,\s*/).flatMap((size, index) => {
      const height = Number.parseFloat(size.split(" ")[1] ?? "");
      if (!(height > 0 && height <= 3) || size.split(" ")[1]!.endsWith("%"))
        return [];
      const position = positions[index % positions.length]!;
      const percent = Number(/(-?[\d.]+)%/.exec(position)?.[1] ?? 0) / 100;
      const shift = /([-+])?\s*(-?[\d.]+)px/.exec(position);
      const px = shift ? Number(shift[2]) * (shift[1] === "-" ? -1 : 1) : 0;
      const fromBottom = /bottom (-?[\d.]+)px/.exec(position);
      const top = fromBottom
        ? box.height - height - Number(fromBottom[1])
        : percent * (box.height - height) + px;
      return [box.top + top + height];
    });
  };
  const all = [...document.querySelectorAll<HTMLElement>("body *")].filter(
    visible,
  );
  const drawsBox = (style: CSSStyleDeclaration) =>
    (!clear(style.backgroundColor) && style.backgroundColor !== paper) ||
    (Number.parseFloat(style.borderLeftWidth) > 0 &&
      !clear(style.borderLeftColor));
  for (const element of all) {
    const box = element.getBoundingClientRect();
    const style = getComputedStyle(element);
    const least = layout.module + 1;
    if (style.display === "inline" || box.width < least || box.height < least)
      continue;
    const ruled = (width: string, color: string) =>
      Number.parseFloat(width) > 0 && !clear(color);
    const filled =
      !clear(style.backgroundColor) && style.backgroundColor !== paper;
    const shadow = /^(rgba?\([^)]*\)) 0px (-?)[\d.]+px 0px 0px inset$/.exec(
      style.boxShadow,
    );
    const shown = shadow && !clear(shadow[1]!);
    const edges = [
      ...(filled || ruled(style.borderTopWidth, style.borderTopColor)
        ? [box.top]
        : []),
      ...(filled || ruled(style.borderBottomWidth, style.borderBottomColor)
        ? [box.bottom]
        : []),
      ...(shown ? [shadow[2] ? box.bottom : box.top] : []),
      ...gradientRules(style, box),
    ];
    for (const y of edges)
      if (offModule(y))
        report("edge", element, `y=${(y + window.scrollY).toFixed(1)}`);
  }

  // Columns: the parts named start on a column line.
  const container = document.querySelector(layout.columns.container);
  if (container && layout.onColumns.length) {
    const style = getComputedStyle(container);
    const box = container.getBoundingClientRect();
    const left = box.left + Number.parseFloat(style.paddingLeft);
    const width =
      box.width -
      Number.parseFloat(style.paddingLeft) -
      Number.parseFloat(style.paddingRight);
    const gutter = at(layout.columns.gutter);
    const step = (width + gutter) / at(layout.columns.count);
    const selectors = layout.onColumns
      .filter(({ from }) => from <= window.innerWidth)
      .map(({ selector }) => selector);
    for (const element of container.querySelectorAll(
      selectors.join(",") || ":not(*)",
    )) {
      if (!visible(element)) continue;
      const start = drawsBox(getComputedStyle(element))
        ? element.getBoundingClientRect().left
        : textRects(element)[0]?.left;
      if (start === undefined) continue;
      const line = Math.round((start - left) / step);
      const off = start - left - line * step;
      if (Math.abs(off) > 1.5)
        report("column", element, `${off.toFixed(1)}px off line ${line + 1}`);
    }
  }

  const canvas = document.createElement("canvas").getContext("2d")!;
  const capHeight = (element: Element) => {
    const style = getComputedStyle(element);
    canvas.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    return canvas.measureText("H").actualBoundingBoxAscent;
  };

  // Rows: cells side by side share a baseline and keep clear of each other.
  for (const { row, cells, baselineFrom = 0, centeredFrom } of layout.rows) {
    for (const element of document.querySelectorAll(row)) {
      if (!visible(element)) continue;
      const measured = cells.flatMap((selector) => {
        const cell = element.querySelector(selector);
        const rects = cell && visible(cell) ? textRects(cell) : [];
        if (!cell || !rects.length) return [];
        // An empty inline block sits on its line's baseline.
        const mark = document.createElement("i");
        mark.style.cssText = "display:inline-block;width:0;height:0";
        cell.prepend(mark);
        const baseline = mark.getBoundingClientRect().bottom;
        mark.remove();
        const own = cell.getBoundingClientRect();
        const cut = getComputedStyle(cell).overflowX !== "visible";
        return [
          {
            selector,
            baseline,
            capHeight: capHeight(cell),
            left: Math.min(...rects.map((rect) => rect.left)),
            right: cut
              ? own.right
              : Math.max(...rects.map((rect) => rect.right)),
            top: rects[0]!.top,
            bottom: rects.at(-1)!.bottom,
          },
        ];
      });
      // Cells of different sizes on one baseline cannot all be centered, so
      // the largest type stands for the row.
      const main = measured.reduce<(typeof measured)[number] | undefined>(
        (best, cell) =>
          best && best.capHeight >= cell.capHeight ? best : cell,
        undefined,
      );
      if (main && centeredFrom !== undefined && innerWidth >= centeredFrom) {
        const box = element.getBoundingClientRect();
        const off =
          main.baseline - main.capHeight / 2 - (box.top + box.height / 2);
        if (Math.abs(off) > 1.5)
          report("center", element, `${main.selector} ${off.toFixed(1)}px`);
      }
      measured.forEach((one, index) => {
        for (const other of measured.slice(index + 1)) {
          // Cells stacked on narrow screens have lines of their own.
          if (one.bottom <= other.top + 2 || other.bottom <= one.top + 2)
            continue;
          const between = `${one.selector} / ${other.selector}`;
          if (
            innerWidth >= baselineFrom &&
            Math.abs(one.baseline - other.baseline) > 0.6
          )
            report(
              "baseline",
              element,
              `${between} ${(other.baseline - one.baseline).toFixed(1)}px`,
            );
          if (one.left < other.right && other.left < one.right)
            report("overlap", element, between);
        }
      });
    }
  }

  // Text: only the sizes of the scale, and none of it cut off.
  const mayCut = layout.mayCut.join(",") || ":not(*)";
  for (const element of all) {
    const hasText = [...element.childNodes].some(
      (node) => node.nodeType === Node.TEXT_NODE && node.textContent!.trim(),
    );
    if (!hasText) continue;
    const style = getComputedStyle(element);
    const size = Number.parseFloat(style.fontSize);
    const sizes = [
      ...layout.typeSizes,
      ...Object.entries(layout.typeSizesIn ?? {}).flatMap(
        ([selector, extra]) => (element.closest(selector) ? extra : []),
      ),
    ];
    if (!sizes.some((allowed) => Math.abs(allowed - size) < 0.05))
      report("type-size", element, `${size}px`);
    if (element.closest(mayCut)) continue;
    const hides = (overflow: string) =>
      overflow === "hidden" || overflow === "clip";
    if (
      (hides(style.overflowX) &&
        element.scrollWidth > element.clientWidth + 1) ||
      (hides(style.overflowY) &&
        element.scrollHeight > element.clientHeight + 1)
    )
      report("cut", element, element.textContent!.trim().slice(0, 24));
  }
  const root = document.documentElement;
  if (root.scrollWidth > root.clientWidth)
    report("spill", root, `${root.scrollWidth - root.clientWidth}px`);
  return [...found.values()];
}
