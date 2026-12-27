import {
  createRefetchScheduler,
  subscribeContestantAnswerEvents,
  type ContestantAnswerChange,
} from "@ictsc/api";

/**
 * 回答が変わった問題のコードを受け取る。まとめた変更ごとに、問題 1 つに
 * つき 1 回だけ呼ぶ。undefined は接続(再接続を含む)を表す。初期取得から
 * 接続までや切断中の変更は届かないので、受け取ったら全体を再取得する。
 */
type AnswerChangeListener = (problemCode: string | undefined) => void;

/**
 * タブが再表示されてから、接続完了(ready)を待たずに再取得するまでの待機時間。
 * 接続が拒否されても、再表示した画面を古い状態のままにしない。
 */
const RESUME_WAIT_MS = 2000;

const listeners = new Set<AnswerChangeListener>();

/**
 * 自チームの回答の変更を SSE で受け、問題一覧・サイドバー・提出履歴・
 * クールダウンの元データ(competition / activity)を再取得する。
 * レイアウトで一度だけ呼ぶ。チームメイトが別の端末で提出しても、
 * 再読み込みなしで「提出済み」に変わる。
 * 接続・再接続時の再取得は 0〜5 秒ばらし、全員が同時に取り直さないようにする。
 * タブが再表示されたときだけは時間をばらさず 1 回で再取得する。接続完了が
 * RESUME_WAIT_MS より遅れたときは先に再取得し、接続完了までの変更を反映するため
 * 接続後にもう 1 回再取得する。
 */
export function useAnswerStream() {
  const { viewer } = useSession();
  const scheduler = createRefetchScheduler<ContestantAnswerChange>(
    (changes) => {
      void refreshNuxtData(["competition", "activity"]);
      if (changes === null) {
        for (const listener of listeners) listener(undefined);
        return;
      }
      const problems = new Set(changes.map((change) => change.problem_code));
      for (const problem of problems)
        for (const listener of listeners) listener(problem);
    },
  );

  useVisibleStream(
    (resumed) => {
      if (resumed) scheduler.refetchAll(RESUME_WAIT_MS);
      const unsubscribe = subscribeContestantAnswerEvents((message) => {
        if (message.type === "answer") scheduler.change(message.change);
        // ready は初回接続でも再取得する。ページの初期取得が終わってから
        // 購読が始まるまでの間の提出を取りこぼさないため。
        else if (resumed) {
          resumed = false;
          scheduler.refetchAll(0);
        } else scheduler.ready();
      });
      return () => {
        scheduler.cancel();
        unsubscribe();
      };
    },
    () => viewer.value?.state === "CONTESTANT",
  );
}

/** 回答の変更を購読する。アンマウント時に自動で解除する。 */
export function onAnswerChange(listener: AnswerChangeListener) {
  listeners.add(listener);
  onUnmounted(() => listeners.delete(listener));
}
