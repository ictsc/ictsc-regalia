import { onMounted, onUnmounted, ref, watch } from "vue";
import {
  clearAsideDrafts,
  isAsideKey,
  loadDraft,
  otherDrafts,
  saveDraft,
  setAsideDraft,
  type Draft,
} from "~/features/draft";

const loadFailed =
  "下書きを読み込めません。このブラウザの保存設定を確認してください。";
const saveFailed =
  "下書きを保存できません。入力内容をコピーして保管してください。";

/**
 * The answer being written, saved in this browser on every change. A tab whose
 * text the contestant has not touched follows the other tabs. Once two tabs
 * hold different texts, both stay saved and `others` lists the texts this tab
 * does not show, until `choose` keeps one of them.
 */
export function useDraft(key: string | null) {
  const body = ref("");
  const savedAt = ref("");
  const error = ref("");
  const others = ref<Draft[]>([]);
  const tab = Math.random().toString(36).slice(2);
  /** The saved draft as this tab last read or wrote it. */
  let seen: string | null = null;
  let seenBody = "";
  /** The contestant typed here since this tab last matched the saved draft. */
  let edited = false;

  function findOthers(key: string) {
    others.value = otherDrafts(localStorage, key, { body: body.value, tab });
  }
  /** Shows the saved draft in this tab. */
  function follow(key: string) {
    seen = localStorage.getItem(key);
    const draft = loadDraft(localStorage, key);
    seenBody = draft?.body ?? "";
    body.value = seenBody;
    savedAt.value = draft?.savedAt ?? "";
    edited = false;
  }
  function save(key: string) {
    if (localStorage.getItem(key) !== seen) {
      const unseen = loadDraft(localStorage, key);
      if (unseen && unseen.body !== body.value)
        setAsideDraft(localStorage, key, unseen);
    }
    const draft = saveDraft(localStorage, key, body.value, tab);
    seen = localStorage.getItem(key);
    seenBody = draft.body;
    savedAt.value = draft.savedAt;
    edited = true;
    findOthers(key);
    if (others.value.length) setAsideDraft(localStorage, key, draft);
  }
  function choose(text: string) {
    if (!key) return;
    try {
      // The other tabs follow this one once the drafts set aside are gone.
      clearAsideDrafts(localStorage, key);
      saveDraft(localStorage, key, text, tab);
      follow(key);
      others.value = [];
      error.value = "";
    } catch {
      body.value = text;
      error.value = saveFailed;
    }
  }
  function onStorage(event: StorageEvent) {
    if (!key || event.key === null || event.storageArea !== localStorage)
      return;
    const aside = isAsideKey(key, event.key);
    if (event.key !== key && !aside) return;
    try {
      const chosen = aside && event.newValue === null;
      if (chosen || (!aside && !edited)) follow(key);
      else if (!aside && loadDraft(localStorage, key)?.body !== body.value)
        setAsideDraft(localStorage, key, {
          body: body.value,
          savedAt: savedAt.value,
          tab,
        });
      findOthers(key);
    } catch {
      error.value = saveFailed;
    }
  }

  onMounted(() => {
    if (!key) return;
    window.addEventListener("storage", onStorage);
    try {
      follow(key);
      findOthers(key);
    } catch {
      error.value = loadFailed;
    }
  });
  onUnmounted(() => window.removeEventListener("storage", onStorage));
  watch(body, (value) => {
    if (!key || value === seenBody) return;
    try {
      save(key);
      error.value = "";
    } catch {
      error.value = saveFailed;
    }
  });

  return { body, savedAt, error, others, choose };
}
