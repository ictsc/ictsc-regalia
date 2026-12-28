import { onMounted, onUnmounted, ref, watch } from "vue";
import {
  clearAsideDrafts,
  hasAsideDrafts,
  isAsideKey,
  loadDraft,
  otherDrafts,
  parseDraft,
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
  /** The text of this tab that is saved; null after a save failed. */
  let savedBody: string | null = "";
  /** The contestant typed here since this tab last followed the saved draft. */
  let edited = false;

  function findOthers(key: string) {
    others.value = otherDrafts(localStorage, key, body.value);
  }
  /** Shows the saved draft in this tab. */
  function follow(key: string) {
    seen = localStorage.getItem(key);
    const draft = parseDraft(seen);
    body.value = savedBody = draft?.body ?? "";
    savedAt.value = draft?.savedAt ?? "";
    edited = false;
  }
  function save(key: string) {
    // Editing the text this tab followed replaces it. A text that this tab has
    // not shown, or that is still one of the choices, is set aside instead.
    if (
      localStorage.getItem(key) !== seen ||
      hasAsideDrafts(localStorage, key)
    ) {
      const last = loadDraft(localStorage, key);
      if (last && last.tab !== tab && last.body !== body.value)
        setAsideDraft(localStorage, key, last);
    }
    const draft = saveDraft(localStorage, key, body.value, tab);
    seen = localStorage.getItem(key);
    if (hasAsideDrafts(localStorage, key))
      setAsideDraft(localStorage, key, draft);
    savedBody = draft.body;
    savedAt.value = draft.savedAt;
    findOthers(key);
    if (!others.value.length)
      clearAsideDrafts(localStorage, key, [body.value], tab);
  }
  /** Another tab saved its text: keeps the one written here as a choice. */
  function keep(key: string) {
    if (loadDraft(localStorage, key)?.body === body.value) return;
    if (savedBody !== body.value) savedAt.value = new Date().toISOString();
    setAsideDraft(localStorage, key, {
      body: body.value,
      savedAt: savedAt.value,
      tab,
    });
    savedBody = body.value;
    error.value = "";
  }
  function choose(text: string) {
    if (!key) return;
    const shown = [body.value, ...others.value.map((draft) => draft.body)];
    try {
      const last = loadDraft(localStorage, key);
      if (last && last.tab !== tab && !shown.includes(last.body))
        setAsideDraft(localStorage, key, last);
      // The other tabs follow this one draft, so it is saved before the texts
      // shown here are removed.
      saveDraft(localStorage, key, text, tab, true);
      follow(key);
      clearAsideDrafts(localStorage, key, shown, tab);
      findOthers(key);
      error.value = "";
    } catch {
      error.value = saveFailed;
    }
  }
  function onStorage(event: StorageEvent) {
    if (!key || event.key === null || event.storageArea !== localStorage)
      return;
    if (event.key !== key && !isAsideKey(key, event.key)) return;
    try {
      if (event.key === key && localStorage.getItem(key) !== seen) {
        const chosen =
          savedBody === body.value && parseDraft(event.newValue)?.chosen;
        if (!edited || chosen) follow(key);
        else keep(key);
      }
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
    if (!key || value === savedBody) return;
    edited = true;
    try {
      save(key);
      error.value = "";
    } catch {
      savedBody = null;
      error.value = saveFailed;
    }
  });

  return { body, savedAt, error, others, choose };
}
