import { api, expectData, expectNoContent, isApiError } from "@ictsc/api";

export async function fetchWebPushConfig() {
  return expectData(await api.GET("/api/v1/contestant/web-push/config"));
}

export async function saveWebPushSubscription(subscription: PushSubscription) {
  const p256dh = subscription.getKey("p256dh");
  const auth = subscription.getKey("auth");
  if (!p256dh || !auth)
    throw new Error("Web Pushの購読鍵を取得できませんでした");
  expectNoContent(
    await api.PUT("/api/v1/contestant/web-push/subscription", {
      body: {
        endpoint: subscription.endpoint,
        keys: {
          p256dh: toBase64URL(p256dh),
          auth: toBase64URL(auth),
        },
      },
    }),
  );
}

export async function deleteWebPushSubscription(endpoint: string) {
  expectNoContent(
    await api.DELETE("/api/v1/contestant/web-push/subscription", {
      body: { endpoint },
    }),
  );
}

/**
 * unsubscribed: this browser has no push subscription.
 * unconfirmed: it has one, but this browser has not seen the server save it.
 * subscribed: it has one and the server confirmed saving it.
 */
export type WebPushStatus = "unsubscribed" | "unconfirmed" | "subscribed";

const confirmedEndpointKey = "webPushConfirmedEndpoint";

function confirmedEndpoint(): string | null {
  try {
    return localStorage.getItem(confirmedEndpointKey);
  } catch {
    return null;
  }
}

function setConfirmedEndpoint(endpoint: string | null) {
  try {
    if (endpoint === null) localStorage.removeItem(confirmedEndpointKey);
    else localStorage.setItem(confirmedEndpointKey, endpoint);
  } catch {
    /* Without storage the subscription shows as unconfirmed after reload. */
  }
}

export function webPushStatus(
  subscription: Pick<PushSubscription, "endpoint"> | null | undefined,
): WebPushStatus {
  if (!subscription) return "unsubscribed";
  return confirmedEndpoint() === subscription.endpoint
    ? "subscribed"
    : "unconfirmed";
}

type PushSubscriptions = Pick<PushManager, "getSubscription" | "subscribe">;

/**
 * Saves this browser's push subscription, creating one if there is none.
 * The browser subscription is removed again only when this call created it
 * and the server definitively refused it (422): after a network failure, a
 * server error or a lost response the server may hold it or accept it on a
 * retry, and an existing subscription may be the one another tab saved.
 */
export async function registerWebPush(
  pushManager: PushSubscriptions,
  applicationServerKey: Uint8Array<ArrayBuffer>,
  save: (
    subscription: PushSubscription,
  ) => Promise<void> = saveWebPushSubscription,
): Promise<{ status: WebPushStatus; error?: unknown }> {
  const existing = await pushManager.getSubscription();
  const subscription =
    existing ??
    (await pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey,
    }));
  try {
    await save(subscription);
  } catch (error) {
    if (existing || !isApiError(error, 422)) {
      // Keep the subscription so that the same one can be saved again; it
      // stays subscribed if an earlier save, perhaps in another tab, was seen.
      return { status: webPushStatus(subscription), error };
    }
    try {
      await subscription.unsubscribe();
    } catch {
      /* The state below shows whether the subscription is still there. */
    }
    const remaining = await pushManager
      .getSubscription()
      .catch(() => subscription);
    return { status: remaining ? "unconfirmed" : "unsubscribed", error };
  }
  setConfirmedEndpoint(subscription.endpoint);
  return { status: "subscribed" };
}

/** Removes the subscription from the server, then from this browser. */
export async function unregisterWebPush(
  pushManager: Pick<PushManager, "getSubscription">,
  remove: (endpoint: string) => Promise<void> = deleteWebPushSubscription,
): Promise<WebPushStatus> {
  const subscription = await pushManager.getSubscription();
  if (subscription) {
    await remove(subscription.endpoint);
    setConfirmedEndpoint(null);
    await subscription.unsubscribe();
  }
  return webPushStatus(await pushManager.getSubscription());
}

export function decodeVAPIDPublicKey(value: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (value.length % 4)) % 4);
  const binary = atob(
    (value + padding).replaceAll("-", "+").replaceAll("_", "/"),
  );
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

function toBase64URL(value: ArrayBuffer): string {
  const bytes = new Uint8Array(value);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary)
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");
}
