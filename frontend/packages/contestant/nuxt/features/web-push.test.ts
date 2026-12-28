import { ApiError } from "@ictsc/api";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { registerWebPush, unregisterWebPush, webPushStatus } from "./web-push";

beforeEach(() => localStorage.clear());

const key = new Uint8Array(new ArrayBuffer(65));

/** A browser push manager holding at most one subscription. */
function fakeBrowser(
  options: { existing?: string; unsubscribe?: "ok" | "false" | "throw" } = {},
) {
  let current: PushSubscription | null = null;
  const make = (endpoint: string) =>
    ({
      endpoint,
      unsubscribe: vi.fn(async () => {
        if (options.unsubscribe === "throw")
          throw new Error("unsubscribe failed");
        if (options.unsubscribe === "false") return false;
        current = null;
        return true;
      }),
    }) as unknown as PushSubscription;
  if (options.existing) current = make(options.existing);
  const pushManager = {
    getSubscription: vi.fn(async () => current),
    subscribe: vi.fn(async () => {
      current = make("https://fcm.googleapis.com/fcm/send/new");
      return current;
    }),
  } as unknown as PushManager;
  return { pushManager, current: () => current };
}

const refused = () =>
  new ApiError("Web Push endpoint is not a supported push service", {
    status: 422,
    code: "validation_error",
  });

describe("registerWebPush", () => {
  it("confirms a saved subscription across reloads", async () => {
    const browser = fakeBrowser();
    const save = vi.fn(async () => undefined);
    const result = await registerWebPush(browser.pushManager, key, save);
    expect(result).toEqual({ status: "subscribed" });
    expect(webPushStatus(browser.current())).toBe("subscribed");
  });

  it("removes a new subscription the server refuses with 422", async () => {
    const browser = fakeBrowser();
    const result = await registerWebPush(browser.pushManager, key, async () => {
      throw refused();
    });
    expect(result.status).toBe("unsubscribed");
    expect(browser.current()).toBeNull();
    expect(webPushStatus(browser.current())).toBe("unsubscribed");
  });

  it.each([
    ["a network failure", new TypeError("Failed to fetch")],
    ["a server error", new ApiError("Internal Server Error", { status: 500 })],
    [
      "a lost response after the server saved it",
      new DOMException("The operation was aborted.", "AbortError"),
    ],
  ])(
    "keeps a new subscription after %s so it can be saved again",
    async (_, error) => {
      const browser = fakeBrowser();
      const result = await registerWebPush(
        browser.pushManager,
        key,
        async () => {
          throw error;
        },
      );
      expect(result).toEqual({ status: "unconfirmed", error });
      const kept = browser.current();
      expect(kept).not.toBeNull();
      expect(kept!.unsubscribe).not.toHaveBeenCalled();
      // After a reload the page still tells it apart from a confirmed one.
      expect(webPushStatus(kept)).toBe("unconfirmed");

      // Saving the same subscription again confirms it.
      const save = vi.fn(async () => undefined);
      expect(await registerWebPush(browser.pushManager, key, save)).toEqual({
        status: "subscribed",
      });
      expect(save).toHaveBeenCalledWith(kept);
      expect(browser.pushManager.subscribe).toHaveBeenCalledTimes(1);
    },
  );

  it("never removes an existing subscription, even on 422", async () => {
    for (const error of [
      refused(),
      new ApiError("Bad Gateway", { status: 502 }),
    ]) {
      localStorage.clear();
      const browser = fakeBrowser({
        existing: "https://fcm.googleapis.com/fcm/send/other-tab",
      });
      const result = await registerWebPush(
        browser.pushManager,
        key,
        async () => {
          throw error;
        },
      );
      expect(result.status).toBe("unconfirmed");
      expect(browser.current()!.unsubscribe).not.toHaveBeenCalled();
      expect(browser.pushManager.subscribe).not.toHaveBeenCalled();
    }
  });

  it("keeps an existing subscription another tab confirmed as subscribed", async () => {
    const endpoint = "https://fcm.googleapis.com/fcm/send/other-tab";
    const browser = fakeBrowser({ existing: endpoint });
    await registerWebPush(browser.pushManager, key, async () => undefined);
    const result = await registerWebPush(browser.pushManager, key, async () => {
      throw new TypeError("Failed to fetch");
    });
    expect(result.status).toBe("subscribed");
    expect(browser.current()!.unsubscribe).not.toHaveBeenCalled();
  });

  it.each(["false", "throw"] as const)(
    "reports a refused subscription that could not be removed (%s)",
    async (unsubscribe) => {
      const browser = fakeBrowser({ unsubscribe });
      const error = refused();
      const result = await registerWebPush(
        browser.pushManager,
        key,
        async () => {
          throw error;
        },
      );
      expect(result).toEqual({ status: "unconfirmed", error });
      // A reload still shows it as unconfirmed, never as subscribed.
      expect(webPushStatus(browser.current())).toBe("unconfirmed");
    },
  );
});

describe("unregisterWebPush", () => {
  it("deletes on the server, then in the browser", async () => {
    const browser = fakeBrowser();
    await registerWebPush(browser.pushManager, key, async () => undefined);
    const remove = vi.fn(async () => undefined);
    expect(await unregisterWebPush(browser.pushManager, remove)).toBe(
      "unsubscribed",
    );
    expect(remove).toHaveBeenCalledWith(
      "https://fcm.googleapis.com/fcm/send/new",
    );
    expect(browser.current()).toBeNull();
  });

  it("shows a browser subscription that stayed as unconfirmed", async () => {
    const browser = fakeBrowser({ unsubscribe: "false" });
    await registerWebPush(browser.pushManager, key, async () => undefined);
    expect(
      await unregisterWebPush(browser.pushManager, async () => undefined),
    ).toBe("unconfirmed");
  });
});
