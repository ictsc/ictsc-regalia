// Images and Mermaid diagrams sit in fields of the page's grid, declared as
// "<columns>x<lines>": an image's title (![alt](/images/net.png "6x12")) or
// a diagram's info string (```mermaid 6x12). At the full page width a field
// is that many 96px columns with their 24px gutters wide and that many 32px
// text lines high; narrower pages keep its exact ratio. The content import
// (backend content_figures.go) rejects images that are not a whole multiple
// of their field.

import { gridAt } from "./table-grid";

export type FigureField = { columns: number; lines: number };

export const figureColumns = [2, 3, 4, 6, 8, 12] as const;
const columnWidth = 96;
const gutterWidth = 24;
const lineHeight = 32;
const maxLines = 48;

export function parseFigureField(text: unknown): FigureField | undefined {
  if (typeof text !== "string") return undefined;
  const match = /^(\d{1,2})x(\d{1,2})$/.exec(text.trim());
  if (!match) return undefined;
  const columns = Number(match[1]);
  const lines = Number(match[2]);
  if (!(figureColumns as readonly number[]).includes(columns)) return undefined;
  if (lines < 1 || lines > maxLines) return undefined;
  return { columns, lines };
}

/** The field's size at the full page width. */
export function fieldSize(field: FigureField): {
  width: number;
  height: number;
} {
  return {
    width: field.columns * columnWidth + (field.columns - 1) * gutterWidth,
    height: field.lines * lineHeight,
  };
}

/** Inline custom properties that application.css sizes .grid-figure with. */
export function fieldStyle(field: FigureField): string {
  const { width, height } = fieldSize(field);
  return `--figure-columns: ${field.columns}; --figure-ratio: ${width} / ${height}`;
}

/**
 * The field for a diagram that declares none: the narrowest standard width
 * that holds it at its own size, within the columns available, then enough
 * lines for its height. A diagram wider than the page is scaled down to the
 * widest field that fits.
 */
export function fieldForDrawing(
  width: number,
  height: number,
  availableColumns: number,
): FigureField {
  const allowed = figureColumns.filter(
    (columns) => columns <= Math.max(2, availableColumns),
  );
  const columns =
    allowed.find(
      (candidate) => fieldSize({ columns: candidate, lines: 1 }).width >= width,
    ) ?? allowed.at(-1)!;
  const scale = Math.min(1, fieldSize({ columns, lines: 1 }).width / width);
  const lines = Math.min(
    maxLines,
    Math.max(1, Math.ceil((height * scale) / lineHeight - 0.01)),
  );
  return { columns, lines };
}

/**
 * The width a diagram is drawn at in a declared field: its own size, or
 * smaller if it would be taller than the field. CSS scales it down further
 * where the field is narrower than the drawing.
 */
export function drawingWidth(
  field: FigureField,
  width: number,
  height: number,
): number {
  return width * Math.min(1, fieldSize(field).height / height);
}

/**
 * Puts drawn diagrams in their fields: a diagram without a declared field
 * gets one (fieldForDrawing). The field sets the columns a diagram takes and
 * the most lines it may take; its height is the drawing's own, which
 * snapToBaseline brings to whole lines.
 */
export function fitDiagramsToFields(root: ParentNode) {
  for (const diagram of root.querySelectorAll<HTMLElement>(
    ".mermaid-diagram.is-rendered",
  )) {
    const svg = diagram.querySelector<SVGSVGElement>(".mermaid-output svg");
    const box = svg?.viewBox.baseVal;
    if (!svg || !box?.width || !box.height) continue;
    let field = parseFigureField(diagram.dataset.figure);
    if (!field) {
      const available =
        gridAt(diagram)?.available ??
        Number.parseInt(
          getComputedStyle(diagram).getPropertyValue("--grid-columns"),
        );
      field = fieldForDrawing(box.width, box.height, available || 12);
      diagram.classList.add("grid-figure");
      diagram.dataset.figure = `${field.columns}x${field.lines}`;
      diagram.dataset.figureAuto = "";
      diagram.setAttribute("style", fieldStyle(field));
    }
    const width = drawingWidth(field, box.width, box.height);
    diagram.style.setProperty("--drawing-width", `${width.toFixed(2)}px`);
    svg.setAttribute("width", String(box.width));
    svg.setAttribute("height", String(box.height));
    svg.setAttribute("preserveAspectRatio", "xMinYMin meet");
  }
}
