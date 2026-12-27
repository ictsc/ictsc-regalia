/** タブが隠れてから購読をやめるまでの猶予。すぐ戻ったときの再接続を避ける。 */
const HIDDEN_GRACE_MS = 2000;

/**
 * タブが見えている間だけ SSE を購読する。HTTP/1.1 の同時接続とアカウントごとの
 * 接続数には上限があり、裏のタブが接続を持つと表のタブが開けなくなるため。
 * connect は購読をやめる関数を返す。resumed は、タブが隠れていた間の変更を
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
