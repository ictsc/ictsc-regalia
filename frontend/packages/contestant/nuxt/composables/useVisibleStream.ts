/** タブが非表示になってから購読を解除するまでの猶予時間。すぐ再表示したときの再接続を避ける。 */
const HIDDEN_GRACE_MS = 2000;

/**
 * タブが表示されている間だけ SSE を購読する。HTTP/1.1 の同時接続数とアカウントごとの
 * 接続数には上限があり、非表示のタブが接続を保持すると表示中のタブで接続できなくなるため。
 * connect は購読を解除する関数を返す。resumed は、タブが非表示だった間の変更を
 * 取りこぼしている可能性があるときに true になる。
 */
export function useVisibleStream(
  connect: (resumed: boolean) => () => void,
  enabled: () => boolean = () => true,
) {
  let disconnect: (() => void) | undefined;
  let closeTimer: ReturnType<typeof setTimeout> | undefined;
  let resumed = false;

  function close() {
    clearTimeout(closeTimer);
    disconnect?.();
    disconnect = undefined;
  }
  function update() {
    clearTimeout(closeTimer);
    if (document.hidden) {
      resumed = true;
      closeTimer = setTimeout(close, HIDDEN_GRACE_MS);
    } else if (enabled()) disconnect ??= connect(resumed);
    else close();
  }

  onMounted(() => {
    document.addEventListener("visibilitychange", update);
    watch(enabled, update, { immediate: true });
  });
  onUnmounted(() => {
    document.removeEventListener("visibilitychange", update);
    close();
  });
}
