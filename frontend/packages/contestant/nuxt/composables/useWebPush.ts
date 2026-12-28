import {
  decodeVAPIDPublicKey,
  fetchWebPushConfig,
  registerWebPush,
  unregisterWebPush,
  webPushStatus,
  type WebPushStatus,
} from "~/features/web-push";

/**
 * This browser's notifications. The state is shared, so the switch in the top
 * bar and the one on the notices page always agree.
 */
export function useWebPush() {
  const { data: config, error: configError } = useAsyncData(
    "web-push-config",
    fetchWebPushConfig,
  );
  const supported = useState("web-push-supported", () => false);
  const status = useState<WebPushStatus>(
    "web-push-status",
    () => "unsubscribed",
  );
  const denied = useState("web-push-denied", () => false);
  const busy = useState("web-push-busy", () => false);
  const error = useState<unknown>("web-push-error", () => undefined);

  onMounted(async () => {
    supported.value =
      "serviceWorker" in navigator &&
      "PushManager" in window &&
      "Notification" in window;
    if (!supported.value) return;
    denied.value = Notification.permission === "denied";
    const registration = await navigator.serviceWorker.getRegistration("/");
    status.value = webPushStatus(
      await registration?.pushManager.getSubscription(),
    );
  });

  async function enable() {
    if (!config.value?.enabled || !config.value.vapid_public_key) return;
    busy.value = true;
    error.value = undefined;
    try {
      const permission = await Notification.requestPermission();
      denied.value = permission === "denied";
      if (permission !== "granted") {
        throw new Error("ブラウザで通知が許可されていません");
      }
      await navigator.serviceWorker.register("/web-push-sw.js", { scope: "/" });
      // subscribe() は有効化済みの Service Worker が必要。登録直後は installing のため待つ。
      const registration = await navigator.serviceWorker.ready;
      const result = await registerWebPush(
        registration.pushManager,
        decodeVAPIDPublicKey(config.value.vapid_public_key),
      );
      status.value = result.status;
      error.value = result.error;
    } catch (e) {
      error.value = e;
    } finally {
      busy.value = false;
    }
  }

  async function disable() {
    busy.value = true;
    error.value = undefined;
    try {
      const registration = await navigator.serviceWorker.getRegistration("/");
      status.value = registration
        ? await unregisterWebPush(registration.pushManager)
        : "unsubscribed";
    } catch (e) {
      error.value = e;
    } finally {
      busy.value = false;
    }
  }

  const state = computed(() => ({
    status: status.value,
    supported: supported.value,
    denied: denied.value,
    serverEnabled: config.value?.enabled,
    busy: busy.value,
    error: error.value ?? configError.value ?? undefined,
  }));
  return { state, enable, disable };
}

export type WebPushState = ReturnType<typeof useWebPush>["state"]["value"];
