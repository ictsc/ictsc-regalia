import type { Page, Route } from "@playwright/test";

export type Deferred = {
  readonly promise: Promise<void>;
  resolve: () => void;
};

export function deferred(): Deferred {
  let resolve: () => void = () => undefined;
  const promise = new Promise<void>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

export function fulfillJson(
  route: Route,
  value: unknown,
  status = 200,
): Promise<void> {
  return route.fulfill({
    status,
    contentType: "application/json; charset=utf-8",
    body: JSON.stringify(value),
  });
}

export async function installEventSourceMock(page: Page): Promise<void> {
  await page.addInitScript(() => {
    type MockSource = EventTarget & {
      readonly url: string;
      readonly withCredentials: boolean;
      closed: boolean;
      readyState: number;
      onerror: ((event: Event) => void) | null;
      close: () => void;
    };
    const sources: MockSource[] = [];
    class MockEventSource extends EventTarget {
      static readonly CONNECTING = 0;
      static readonly OPEN = 1;
      static readonly CLOSED = 2;

      readonly CONNECTING = 0;
      readonly OPEN = 1;
      readonly CLOSED = 2;
      readonly url: string;
      readonly withCredentials: boolean;
      closed = false;
      readyState = MockEventSource.OPEN;
      onerror: ((event: Event) => void) | null = null;
      onmessage: ((event: MessageEvent) => void) | null = null;
      onopen: ((event: Event) => void) | null = null;

      constructor(url: string | URL, init?: EventSourceInit) {
        super();
        this.url = String(url);
        this.withCredentials = init?.withCredentials ?? false;
        sources.push(this);
      }

      close() {
        this.closed = true;
        this.readyState = MockEventSource.CLOSED;
      }
    }

    const target = window as unknown as {
      EventSource: typeof EventSource;
      __e2eEventSources: MockSource[];
      __emitE2eSse: (url: string, event: string, data: unknown) => number;
    };
    target.EventSource = MockEventSource as unknown as typeof EventSource;
    target.__e2eEventSources = sources;
    target.__emitE2eSse = (url, event, data) => {
      let delivered = 0;
      for (const source of sources) {
        if (source.closed || source.url !== url) continue;
        source.dispatchEvent(
          new MessageEvent(event, { data: JSON.stringify(data) }),
        );
        delivered += 1;
      }
      return delivered;
    };
  });
}

export async function emitSse(
  page: Page,
  url: string,
  event: string,
  data: unknown,
): Promise<void> {
  await page.waitForFunction((streamUrl) => {
    const target = window as unknown as {
      __e2eEventSources?: Array<{ url: string; closed: boolean }>;
    };
    return target.__e2eEventSources?.some(
      (source) => !source.closed && source.url === streamUrl,
    );
  }, url);
  const delivered = await page.evaluate(
    ({ streamUrl, eventName, payload }) => {
      const target = window as unknown as {
        __emitE2eSse: (
          sourceUrl: string,
          sourceEvent: string,
          sourceData: unknown,
        ) => number;
      };
      return target.__emitE2eSse(streamUrl, eventName, payload);
    },
    { streamUrl: url, eventName: event, payload: data },
  );
  if (delivered === 0) {
    throw new Error(`No active EventSource for ${url}`);
  }
}

/** タブの切り替えを再現する。ヘッドレスのブラウザでは、どのページも表のままになる。 */
export async function setTabHidden(page: Page, hidden: boolean): Promise<void> {
  await page.evaluate((value) => {
    Object.defineProperty(document, "hidden", {
      configurable: true,
      get: () => value,
    });
    document.dispatchEvent(new Event("visibilitychange"));
  }, hidden);
}

/** いま開いている API の SSE の URL。 */
export function openStreams(page: Page): Promise<string[]> {
  return page.evaluate(() =>
    (
      window as unknown as {
        __e2eEventSources: { url: string; closed: boolean }[];
      }
    ).__e2eEventSources
      .filter((source) => !source.closed && source.url.startsWith("/api/"))
      .map((source) => source.url)
      .sort(),
  );
}

/** API が接続を拒否したとき(429 や 503)の、開いている SSE の動きを再現する。 */
export async function refuseStream(page: Page, url: string): Promise<void> {
  await page.evaluate((streamUrl) => {
    for (const source of (
      window as unknown as {
        __e2eEventSources: (EventSource & { closed: boolean })[];
      }
    ).__e2eEventSources) {
      if (source.closed || source.url !== streamUrl) continue;
      source.close();
      source.onerror?.(new Event("error"));
    }
  }, url);
}
