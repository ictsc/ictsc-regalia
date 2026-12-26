import { expect, type Page } from "@playwright/test";
import { inspectInPage } from "./inspect";
import type { Finding, Layout } from "./types";

export type { Finding, Layout } from "./types";

export function defineLayout(layout: Layout): Layout {
  return layout;
}

/** Everything on the page, as it stands now, that breaks the layout. */
export async function inspectLayout(
  page: Page,
  layout: Layout,
): Promise<Finding[]> {
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  return page.evaluate(inspectInPage, layout);
}

/** Waits until the page keeps to the layout, or fails with what does not. */
export async function expectLayout(
  page: Page,
  layout: Layout,
  message?: string,
) {
  await expect
    .poll(
      async () =>
        (await inspectLayout(page, layout)).map(
          ({ rule, element, detail }) => `${rule}: ${element} ${detail}`,
        ),
      { message },
    )
    .toEqual([]);
}
