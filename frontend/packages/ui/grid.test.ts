/// <reference types="vite/client" />
import { describe, expect, it } from "vitest";

// The grid system in styles.css: five type sizes, and margins, paddings and
// gaps on the 8px module (4px and 12px are the half steps for small parts).
// Values of 3px and less are borders and optical nudges, not spacing.

const stylesheets = import.meta.glob<string>(
  [
    "./*.css",
    "./components/**/*.vue",
    "../contestant/nuxt/**/*.vue",
    "../admin/nuxt/**/*.vue",
    "../admin/nuxt/assets/*.css",
  ],
  { query: "?raw", import: "default", eager: true },
);

function styleText(path: string, source: string): string {
  if (!path.endsWith(".vue")) return source;
  return [...source.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)]
    .map((match) => match[1])
    .join("\n");
}

function declarations(property: RegExp): [string, string][] {
  const found: [string, string][] = [];
  for (const [path, source] of Object.entries(stylesheets)) {
    const css = styleText(path, source).replace(/\/\*[\s\S]*?\*\//g, "");
    for (const match of css.matchAll(
      /(?:^|[;{\s])([a-z-]+)\s*:\s*([^;{}]+);/g,
    )) {
      if (property.test(match[1]!)) found.push([path, match[2]!.trim()]);
    }
  }
  return found;
}

const typeSize =
  /^(var\(--(type-(caption|body|lead|title|display)|header-(label|value|primary)-size|table-header-size)\)|inherit|[\d.]+(em|%))$/;

function onModule(px: number): boolean {
  return px <= 3 || px === 4 || px === 12 || px % 8 === 0;
}

describe("grid system", () => {
  it("finds the stylesheets", () => {
    expect(Object.keys(stylesheets).length).toBeGreaterThan(10);
  });

  it("uses only the five type sizes", () => {
    const offScale = declarations(/^font-size$/).filter(
      ([, value]) => !typeSize.test(value),
    );
    expect(offScale).toEqual([]);
  });

  it("keeps margins, paddings and gaps on the 8px module", () => {
    const offModule = declarations(
      /^((margin|padding)(-[a-z-]+)?|gap|row-gap|column-gap)$/,
    ).filter(([, value]) => {
      // Arithmetic on the grid tokens is checked where the tokens are set.
      const plain = value.replace(/calc\([^)]*\)/g, "");
      return [...plain.matchAll(/-?(\d+(?:\.\d+)?)px/g)].some(
        (match) => !onModule(Number(match[1])),
      );
    });
    expect(offModule).toEqual([]);
  });
});
