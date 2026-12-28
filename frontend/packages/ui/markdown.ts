// Renders Markdown from problems, notices, rules, answers and profiles to
// HTML that MarkdownContent puts in the page with v-html. The input may be
// written by contestants, so raw HTML is dropped and the tree is sanitized
// first; image rewriting, KaTeX (trust: false) and Shiki run only on the
// sanitized tree. Keep that order when adding plugins. Mermaid blocks are
// only marked here; mermaid.ts draws them in the browser.
import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import remarkRehype from "remark-rehype";
import rehypeSanitize, { defaultSchema } from "rehype-sanitize";
import rehypeKatex from "rehype-katex";
import rehypeShiki from "@shikijs/rehype";
import rehypeStringify from "rehype-stringify";
import { fieldStyle, parseFigureField } from "./figure-field";

type HastNode = {
  type: string;
  tagName?: string;
  properties?: Record<string, unknown>;
  children?: HastNode[];
  value?: string;
};

type MdastNode = {
  type: string;
  lang?: string | null;
  meta?: string | null;
  data?: { hProperties?: Record<string, unknown> };
  children?: MdastNode[];
};

/**
 * Carries a ```mermaid block's field ("```mermaid 6x12") to the code element,
 * where the sanitizer keeps it only if it looks like a field.
 */
function remarkMermaidField() {
  return (tree: MdastNode) => {
    const visit = (node: MdastNode) => {
      if (node.type === "code" && node.lang === "mermaid" && node.meta) {
        const field = node.meta.trim().split(/\s+/)[0];
        node.data = {
          ...node.data,
          hProperties: { ...node.data?.hProperties, dataFigure: field },
        };
      }
      node.children?.forEach(visit);
    };
    visit(tree);
  };
}

/** Sizes an element to its grid field (figure-field.ts). */
function markFigure(node: HastNode, fieldText: unknown, className: string[]) {
  const field = parseFigureField(fieldText);
  if (!field) return false;
  node.properties = {
    ...node.properties,
    className: [...className, "grid-figure"],
    dataFigure: `${field.columns}x${field.lines}`,
    style: fieldStyle(field),
  };
  return true;
}

/** Maps a content image file name to the URL that serves it. */
export type ImageUrl = (name: string) => string;

// Content repositories reference their images as /images/<file>; each app
// serves them from its own authenticated API path.
let defaultImageUrl: ImageUrl | undefined;

/** Sets how "/images/<file>" sources are rewritten when no per-render URL is given. */
export function setMarkdownImageUrl(imageUrl: ImageUrl | undefined) {
  defaultImageUrl = imageUrl;
}

export function rewriteImageSource(
  src: string,
  imageUrl = defaultImageUrl,
): string {
  return imageUrl && src.startsWith("/images/")
    ? imageUrl(decodeURIComponent(src.slice("/images/".length)))
    : src;
}

function rehypeContentImages() {
  return (tree: HastNode, file: { data: Record<string, unknown> }) => {
    const imageUrl =
      (file.data.imageUrl as ImageUrl | undefined) ?? defaultImageUrl;
    const blockExternal = file.data.blockExternalImages === true;
    const visit = (node: HastNode) => {
      if (node.tagName === "img" && typeof node.properties?.src === "string") {
        const src = node.properties.src;
        if (blockExternal && !src.startsWith("/images/")) {
          // Loading it would tell the image's host who read the text and when.
          const alt =
            typeof node.properties.alt === "string" ? node.properties.alt : "";
          node.tagName = "span";
          node.properties = { className: ["blocked-image"] };
          node.children = [
            {
              type: "text",
              value: `[外部の画像は表示しません${alt ? `: ${alt}` : ""}] ${src}`,
            },
          ];
          return;
        }
        node.properties.src = rewriteImageSource(src, imageUrl);
        // The title declares the image's field; it is not shown.
        if (markFigure(node, node.properties.title, [])) {
          delete node.properties.title;
        }
      }
      node.children?.forEach(visit);
    };
    visit(tree);
  };
}

/**
 * Keeps ```mermaid code as plain text in a .mermaid-diagram box instead of a
 * highlighted code block, so MarkdownContent can draw it.
 */
function rehypeMermaidBlocks() {
  return (tree: HastNode, file: { data: Record<string, unknown> }) => {
    if (file.data.mermaid !== true) return;
    const visit = (node: HastNode) => {
      node.children?.forEach((child, index) => {
        const code = child.tagName === "pre" ? child.children?.[0] : undefined;
        const className = code?.properties?.className;
        if (
          code?.tagName === "code" &&
          Array.isArray(className) &&
          className.includes("language-mermaid")
        ) {
          const source = (code.children ?? [])
            .map((text) => text.value ?? "")
            .join("");
          const box: HastNode = {
            type: "element",
            tagName: "div",
            properties: { className: ["mermaid-diagram"] },
            children: [
              {
                type: "element",
                tagName: "pre",
                properties: { className: ["mermaid-source"] },
                children: [{ type: "text", value: source }],
              },
            ],
          };
          markFigure(box, code.properties?.dataFigure, ["mermaid-diagram"]);
          node.children![index] = box;
          return;
        }
        visit(child);
      });
    };
    visit(tree);
  };
}

const processor = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkMath)
  .use(remarkMermaidField)
  .use(remarkRehype, {
    footnoteLabel: "脚注",
    footnoteBackLabel: "本文へ戻る",
  })
  .use(rehypeSanitize, {
    ...defaultSchema,
    attributes: {
      ...defaultSchema.attributes,
      code: [
        ["className", /^language-./, "math-inline", "math-display"],
        ["dataFigure", /^\d{1,2}x\d{1,2}$/],
      ],
    },
  })
  .use(rehypeContentImages)
  .use(rehypeMermaidBlocks)
  .use(rehypeKatex, { trust: false })
  .use(rehypeShiki, {
    // Both palettes are inlined; application.css switches to the dark one.
    themes: { light: "github-light", dark: "github-dark" },
    // Languages commonly used in troubleshooting reports; others fall back to text.
    langs: [
      "javascript",
      "typescript",
      "bash",
      "shellscript",
      "sh",
      "zsh",
      "console",
      "powershell",
      "json",
      "jsonc",
      "yaml",
      "toml",
      "ini",
      "xml",
      "html",
      "css",
      "markdown",
      "go",
      "python",
      "c",
      "cpp",
      "csharp",
      "java",
      "kotlin",
      "rust",
      "ruby",
      "php",
      "perl",
      "lua",
      "sql",
      "diff",
      "dockerfile",
      "nginx",
      "apache",
      "makefile",
      "hcl",
      "ssh-config",
      "systemd",
      "log",
    ],
    fallbackLanguage: "text",
  })
  .use(rehypeStringify);
export async function renderMarkdown(
  markdown: string,
  options: {
    imageUrl?: ImageUrl;
    blockExternalImages?: boolean;
    /** Leave ```mermaid blocks for mermaid.ts to draw. */
    mermaid?: boolean;
  } = {},
): Promise<string> {
  return String(
    await processor.process({
      value: markdown,
      data: {
        imageUrl: options.imageUrl,
        blockExternalImages: options.blockExternalImages,
        mermaid: options.mermaid,
      },
    }),
  );
}
