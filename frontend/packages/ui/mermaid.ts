// Draws the ```mermaid blocks that markdown.ts leaves in rendered Markdown
// as SVG in the browser. Mermaid is large, so it is loaded only when a page
// has a diagram. Diagrams can be written by contestants, and Mermaid loads
// some resources while it draws, before its SVG reaches us. So a diagram
// that names an image or a stylesheet is not drawn at all, directives cannot
// change the styling or sanitizer settings, HTML in labels is limited to
// text formatting, and the finished SVG is stripped once more.
import type { Mermaid } from "mermaid";

let mermaidModule: Promise<Mermaid> | undefined;
// Mermaid's settings are global, so diagrams are drawn one batch at a time.
let queue: Promise<unknown> = Promise.resolve();
let nextId = 0;

function loadMermaid() {
  mermaidModule ??= import("mermaid").then((module) => module.default);
  return mermaidModule;
}

const outsideUrl = /url\(\s*['"]?(?!#)/i;

// Mermaid fetches node images (A@{ img: "..." }) and CSS resources itself.
const imageShape = /@\{[^}]*\bimg\b/i;
const cssResource = /\burl\s*\(|image-set\s*\(|@import/i;

/** Reports whether drawing source would make Mermaid load a resource. */
export function loadsResources(source: string): boolean {
  return imageShape.test(source) || cssResource.test(source);
}

// Mermaid's own secure keys plus everything that changes styling or the
// sanitizer, so %%{init}%% directives in a diagram cannot set them.
const secure = [
  "secure",
  "securityLevel",
  "startOnLoad",
  "maxTextSize",
  "suppressErrorRendering",
  "maxEdges",
  "dompurifyConfig",
  "theme",
  "themeCSS",
  "themeVariables",
  "darkMode",
  "fontFamily",
  "altFontFamily",
  "htmlLabels",
];
// Labels may use text formatting only: no images, media or styles.
const dompurifyConfig = {
  ALLOWED_TAGS: [
    "b",
    "strong",
    "i",
    "em",
    "u",
    "s",
    "sub",
    "sup",
    "small",
    "code",
    "br",
    "span",
    "div",
    "p",
  ],
  ALLOWED_ATTR: ["class"],
};

/**
 * Removes images, links and url() references to anything outside the SVG,
 * so a diagram never makes the reader's browser contact another host.
 */
export function removeExternalReferences(root: Element) {
  for (const element of root.querySelectorAll(
    "image, img, use, foreignObject img",
  ))
    element.remove();
  for (const link of root.querySelectorAll("a"))
    link.replaceWith(...link.childNodes);
  for (const style of root.querySelectorAll("style"))
    if (outsideUrl.test(style.textContent ?? "")) style.remove();
  for (const element of [root, ...root.querySelectorAll("*")])
    for (const attribute of [...element.attributes])
      if (
        outsideUrl.test(attribute.value) ||
        /^(xlink:)?href$|^src$/i.test(attribute.name)
      )
        element.removeAttribute(attribute.name);
}

function siteFont(style: CSSStyleDeclaration): string {
  return style.getPropertyValue("--sans-id").trim() || style.fontFamily;
}

/**
 * Mermaid measures labels with the fonts loaded when it draws, so load the
 * label face first: IBM Plex Sans JP for Latin text and Zen Kaku Gothic New
 * (bold) for Japanese, as fonts.ts loads them.
 */
async function loadLabelFonts(element: Element) {
  const size =
    getComputedStyle(element).getPropertyValue("--type-body").trim() || "16px";
  const family = siteFont(getComputedStyle(element));
  await Promise.all([
    document.fonts.load(`400 ${size} ${family}`, "Aa0"),
    document.fonts.load(`700 ${size} ${family}`, "あ漢"),
  ]).catch(() => undefined);
}

/**
 * The weight of the site's own drawings: 2px outlines and lines, bold
 * labels, and one emphasis that authors give a node with ":::accent" (or
 * "class id accent"): accent fill with paper text, or in the dark theme,
 * where light text on the accent is hard to read, accent text on a light
 * fill.
 */
function emphasisCSS(
  paper: string,
  ink: string,
  accent: string,
  dark: boolean,
): string {
  const fill = dark ? ink : accent;
  const text = dark ? accent : paper;
  return `
    .node rect, .node polygon, .node circle, .node ellipse, .node path,
    .cluster rect, .actor, .note, .task, rect.labelBox {
      stroke-width: 2px;
    }
    .flowchart-link, .edgePath .path, .messageLine0, .messageLine1,
    .relation, .transition {
      stroke-width: 2px;
    }
    .nodeLabel, .edgeLabel, .label, .actor, .messageText, .noteText,
    .taskText, .sectionTitle, .titleText, text {
      font-weight: 700;
    }
    .edgeLabel, .edgeLabel p, .labelBkg {
      background-color: ${paper};
    }
    .node.accent rect, .node.accent polygon, .node.accent circle,
    .node.accent ellipse, .node.accent path {
      fill: ${fill} !important;
      stroke: ${fill} !important;
    }
    .node.accent .nodeLabel, .node.accent .nodeLabel *, .node.accent text {
      color: ${text} !important;
      fill: ${text} !important;
    }
    marker path { stroke: ${ink}; }
  `;
}

/**
 * Mermaid settings in the site's colors (styles.css): ink lines and text on
 * the page's paper, nodes outlined rather than filled, and the accent only
 * where Mermaid marks something (active and critical items). Both themes
 * read the custom properties, so dark mode follows the site.
 */
export function siteTheme(element: Element) {
  const style = getComputedStyle(element);
  const color = (name: string, fallback: string) =>
    style.getPropertyValue(name).trim() || fallback;
  const paper = color("--paper", "#ffffff");
  const ink = color("--ink", "#1d1d1d");
  const accent = color("--accent", "#e40046");
  const muted = color("--disabled", "#6f6f6f");
  return {
    theme: "base" as const,
    darkMode: document.documentElement.dataset.theme === "dark",
    // The site's label face and text size, so a diagram drawn at its own size
    // reads like the page around it.
    fontFamily: siteFont(style),
    // Straight segments sit better on the grid than Mermaid's curves.
    flowchart: { curve: "linear" as const },
    themeCSS: emphasisCSS(
      paper,
      ink,
      accent,
      document.documentElement.dataset.theme === "dark",
    ),
    themeVariables: {
      background: paper,
      fontSize: style.getPropertyValue("--type-body").trim() || "16px",
      primaryColor: paper,
      primaryTextColor: ink,
      primaryBorderColor: ink,
      secondaryColor: paper,
      secondaryTextColor: ink,
      secondaryBorderColor: ink,
      tertiaryColor: paper,
      tertiaryTextColor: ink,
      tertiaryBorderColor: ink,
      lineColor: ink,
      textColor: ink,
      mainBkg: paper,
      nodeBorder: ink,
      nodeTextColor: ink,
      clusterBkg: paper,
      clusterBorder: muted,
      titleColor: ink,
      edgeLabelBackground: paper,
      noteBkgColor: paper,
      noteTextColor: ink,
      noteBorderColor: muted,
      actorBkg: paper,
      actorBorder: ink,
      actorTextColor: ink,
      actorLineColor: ink,
      signalColor: ink,
      signalTextColor: ink,
      labelBoxBkgColor: paper,
      labelBoxBorderColor: ink,
      labelTextColor: ink,
      loopTextColor: ink,
      activationBkgColor: paper,
      activationBorderColor: ink,
      sequenceNumberColor: paper,
      sectionBkgColor: paper,
      altSectionBkgColor: paper,
      taskBkgColor: paper,
      taskBorderColor: ink,
      taskTextColor: ink,
      taskTextOutsideColor: ink,
      activeTaskBkgColor: accent,
      activeTaskBorderColor: accent,
      critBkgColor: accent,
      critBorderColor: accent,
      doneTaskBkgColor: muted,
      doneTaskBorderColor: muted,
      gridColor: muted,
      todayLineColor: accent,
      pie1: ink,
      pie2: accent,
      pie3: muted,
      pieStrokeColor: paper,
      pieOuterStrokeColor: ink,
      pieTitleTextColor: ink,
      pieSectionTextColor: paper,
      pieLegendTextColor: ink,
    },
  };
}

/**
 * Draws every .mermaid-diagram under root in the current theme. A diagram
 * that cannot be parsed keeps showing its source with a note.
 */
export function renderDiagrams(root: ParentNode): Promise<void> {
  const diagrams = [...root.querySelectorAll<HTMLElement>(".mermaid-diagram")];
  if (!diagrams.length) return Promise.resolve();
  const run = queue.then(async () => {
    const [mermaid] = await Promise.all([
      loadMermaid(),
      loadLabelFonts(diagrams[0]!),
    ]);
    mermaid.initialize({
      startOnLoad: false,
      securityLevel: "strict",
      secure,
      dompurifyConfig,
      ...siteTheme(diagrams[0]!),
    });
    for (const diagram of diagrams) {
      const source = diagram.querySelector(".mermaid-source")?.textContent;
      if (!source || !diagram.isConnected) continue;
      const id = `mermaid-${++nextId}`;
      let output = diagram.querySelector<HTMLElement>(".mermaid-output");
      if (!output) {
        output = document.createElement("div");
        output.className = "mermaid-output";
        diagram.append(output);
      }
      if (loadsResources(source)) {
        output.textContent = "外部の画像やスタイルを読み込む図は表示しません。";
        diagram.classList.add("is-failed");
        diagram.classList.remove("is-rendered");
        continue;
      }
      try {
        const { svg } = await mermaid.render(id, source);
        output.innerHTML = svg;
        removeExternalReferences(output);
        diagram.classList.add("is-rendered");
        diagram.classList.remove("is-failed");
      } catch {
        // Mermaid leaves its scratch element behind when parsing fails.
        document.getElementById(`d${id}`)?.remove();
        output.textContent =
          "図を描画できませんでした。記法を確認してください。";
        diagram.classList.add("is-failed");
        diagram.classList.remove("is-rendered");
      }
    }
  });
  queue = run.catch(() => undefined);
  return run;
}
