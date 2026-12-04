import type { components } from "./schema";

export type ContestantDeployment =
  components["schemas"]["ContestantDeployment"];
export type AdminDeployment = components["schemas"]["AdminDeployment"];
type ContestantSnapshot =
  components["schemas"]["ContestantDeploymentsResponse"];
type ContestantUpdate = components["schemas"]["ContestantDeploymentResponse"];
type AdminSnapshot = components["schemas"]["AdminDeploymentsResponse"];
type AdminUpdate = components["schemas"]["AdminDeploymentResponse"];

export type ContestantDeploymentStreamMessage =
  | { type: "snapshot"; deployments: ContestantSnapshot["deployments"] }
  | { type: "deployment"; deployment: ContestantUpdate["deployment"] };

export type AdminDeploymentStreamMessage =
  | { type: "snapshot"; deployments: AdminSnapshot["deployments"] }
  | { type: "deployment"; deployment: AdminUpdate["deployment"] };

export function subscribeContestantDeploymentEvents(
  url: string,
  onMessage: (message: ContestantDeploymentStreamMessage) => void,
  onError?: (event: Event) => void,
): () => void {
  return subscribeDeploymentEvents<ContestantSnapshot, ContestantUpdate>(
    url,
    onMessage,
    onError,
  );
}

export function subscribeAdminDeploymentEvents(
  url: string,
  onMessage: (message: AdminDeploymentStreamMessage) => void,
  onError?: (event: Event) => void,
): () => void {
  return subscribeDeploymentEvents<AdminSnapshot, AdminUpdate>(
    url,
    onMessage,
    onError,
  );
}

function subscribeDeploymentEvents<
  Snapshot extends ContestantSnapshot | AdminSnapshot,
  Update extends ContestantUpdate | AdminUpdate,
>(
  url: string,
  onMessage: (
    message:
      | { type: "snapshot"; deployments: Snapshot["deployments"] }
      | { type: "deployment"; deployment: Update["deployment"] },
  ) => void,
  onError?: (event: Event) => void,
): () => void {
  return subscribeSSE<{ snapshot: Snapshot; deployment: Update }>(
    url,
    {
      snapshot: (data) =>
        onMessage({ type: "snapshot", deployments: data.deployments }),
      deployment: (data) =>
        onMessage({ type: "deployment", deployment: data.deployment }),
    },
    onError,
  );
}

export type ContestantAnswerChange =
  components["schemas"]["ContestantAnswerChange"];
export type AdminAnswerChange = components["schemas"]["AdminAnswerChange"];

/**
 * ready は接続・再接続のたびに届く。取りこぼしを回復するため、受け取ったら
 * 回答の一覧を再取得する。answer は変更された回答の識別子だけを運ぶ。
 */
export type AnswerStreamMessage<Change> =
  { type: "ready" } | { type: "answer"; change: Change };

export function subscribeContestantAnswerEvents(
  onMessage: (message: AnswerStreamMessage<ContestantAnswerChange>) => void,
  onError?: (event: Event) => void,
): () => void {
  return subscribeAnswerEvents(
    "/api/v1/contestant/answers/stream",
    onMessage,
    onError,
  );
}

export function subscribeAdminAnswerEvents(
  onMessage: (message: AnswerStreamMessage<AdminAnswerChange>) => void,
  onError?: (event: Event) => void,
): () => void {
  return subscribeAnswerEvents(
    "/api/v1/admin/answers/stream",
    onMessage,
    onError,
  );
}

function subscribeAnswerEvents<Change>(
  url: string,
  onMessage: (message: AnswerStreamMessage<Change>) => void,
  onError?: (event: Event) => void,
): () => void {
  return subscribeSSE<{ ready: unknown; answer: Change }>(
    url,
    {
      ready: () => onMessage({ type: "ready" }),
      answer: (change) => onMessage({ type: "answer", change }),
    },
    onError,
  );
}

/**
 * 接続が拒否されている間に画面へ出す案内。EventSource からは拒否の理由
 * (接続数の上限、サーバーの混雑、ログイン切れなど)を区別できないため、
 * 接続障害全般に合う表現にする。
 */
export const STREAM_REFUSED_MESSAGE =
  "リアルタイム更新の接続が切れています。ほかのタブを閉じるか、しばらく待ってください。自動で再接続します。";

/** EventSource.CLOSED。テストの代替実装にも同じ値を使わせるため定数にする。 */
const CLOSED = 2;
/**
 * 接続自体が拒否されたときの再試行間隔(初回と上限)。EventSource では
 * 応答の Retry-After を読めないため、API が返す待ち時間(10 秒)を下回らない
 * よう、間隔の 1〜1.5 倍だけ待つ。
 */
const RETRY_MIN_MS = 10_000;
const RETRY_MAX_MS = 60_000;

const refusedStreams = new Set<object>();
const refusedListeners = new Set<(refused: boolean) => void>();

function setRefused(stream: object, refused: boolean) {
  const before = refusedStreams.size > 0;
  if (refused) refusedStreams.add(stream);
  else refusedStreams.delete(stream);
  const after = refusedStreams.size > 0;
  if (before !== after)
    for (const listener of refusedListeners) listener(after);
}

/**
 * どれかの SSE 接続が拒否されて再試行を待っているかを知らせる。登録時にも
 * 現在の状態で一度呼ぶ。戻り値で登録を解除する。
 */
export function onStreamRefused(
  listener: (refused: boolean) => void,
): () => void {
  refusedListeners.add(listener);
  listener(refusedStreams.size > 0);
  return () => refusedListeners.delete(listener);
}

/**
 * 名前付き SSE イベントごとに JSON を解釈して渡す。戻り値で接続を閉じる。
 *
 * 429(アカウントの接続数上限)や 503(サーバーの接続数上限)などで接続
 * 自体が拒否されると、EventSource は再接続しない。そのときは 10 秒から
 * 60 秒まで倍々に間隔を空けて接続し直し、その間は onStreamRefused で
 * 案内を出せるようにする。通常の切断は EventSource 自身が再接続する。
 */
function subscribeSSE<Events extends Record<string, unknown>>(
  url: string,
  handlers: { [Name in keyof Events]: (data: Events[Name]) => void },
  onError?: (event: Event) => void,
): () => void {
  const stream = {};
  let source: EventSource | undefined;
  let stopped = false;
  let retryTimer: ReturnType<typeof setTimeout> | undefined;
  let retryDelay = RETRY_MIN_MS;

  const open = () => {
    retryTimer = undefined;
    const current = new EventSource(url, { withCredentials: true });
    source = current;
    for (const name of Object.keys(handlers) as (keyof Events & string)[]) {
      current.addEventListener(name, ((event: MessageEvent<string>) => {
        retryDelay = RETRY_MIN_MS;
        setRefused(stream, false);
        let data: Events[typeof name];
        try {
          data = JSON.parse(event.data) as Events[typeof name];
        } catch (error) {
          console.error(`Invalid SSE ${name} event`, error);
          return;
        }
        handlers[name](data);
      }) as EventListener);
    }
    current.onerror = (event) => {
      onError?.(event);
      if (current.readyState !== CLOSED || stopped) return;
      setRefused(stream, true);
      const delay = retryDelay + (Math.random() * retryDelay) / 2;
      retryDelay = Math.min(retryDelay * 2, RETRY_MAX_MS);
      retryTimer = setTimeout(open, delay);
    };
  };

  open();
  return () => {
    stopped = true;
    clearTimeout(retryTimer);
    setRefused(stream, false);
    source?.close();
  };
}
