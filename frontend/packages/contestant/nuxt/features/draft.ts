/**
 * tab は下書きを保存したタブの識別子（ページを開くたびに発行）。
 * chosen は競合した下書きから利用者が選んだ直後の保存であることを表す。
 */
export type Draft = {
  body: string;
  savedAt: string;
  tab: string;
  chosen?: boolean;
};
export function draftKey(name: string, team: number, problem: string) {
  return `regalia/draft/v1/${encodeURIComponent(name)}/${team}/${encodeURIComponent(problem)}`;
}
export function loadDraft(
  storage: Pick<Storage, "getItem">,
  key: string,
): Draft | null {
  return parseDraft(storage.getItem(key));
}
export function parseDraft(raw: string | null): Draft | null {
  if (!raw) return null;
  const draft: unknown = JSON.parse(raw);
  if (
    typeof draft !== "object" ||
    !draft ||
    !("body" in draft) ||
    !("savedAt" in draft) ||
    typeof draft.body !== "string" ||
    typeof draft.savedAt !== "string"
  )
    throw new Error("保存された下書きを読み込めません");
  return {
    body: draft.body,
    savedAt: draft.savedAt,
    // Drafts saved before tabs were told apart have no tab.
    tab: "tab" in draft && typeof draft.tab === "string" ? draft.tab : "",
    chosen: "chosen" in draft && draft.chosen === true,
  };
}
export function saveDraft(
  storage: Pick<Storage, "setItem">,
  key: string,
  body: string,
  tab: string,
  chosen = false,
): Draft {
  const draft = { body, savedAt: new Date().toISOString(), tab, chosen };
  storage.setItem(key, JSON.stringify(draft));
  return draft;
}

/**
 * While tabs hold different texts, each tab's latest text also stays under the
 * draft's own key, one per tab. Other tabs neither change nor remove it until
 * the contestant chooses which text to keep.
 */
const asidePrefix = (key: string) => `${key}/`;
export function isAsideKey(key: string, candidate: string) {
  return candidate.startsWith(asidePrefix(key));
}
export function setAsideDraft(storage: Storage, key: string, draft: Draft) {
  const own = asidePrefix(key) + draft.tab;
  const saved = loadDraft(storage, own);
  if (saved && saved.savedAt > draft.savedAt) return;
  storage.setItem(own, JSON.stringify(draft));
}
function asideKeys(storage: Storage, key: string) {
  return Object.keys(storage).filter((other) => isAsideKey(key, other));
}
export function hasAsideDrafts(storage: Storage, key: string) {
  return asideKeys(storage, key).length > 0;
}
/** The texts set aside, and the last saved one, that differ from `body`. */
export function otherDrafts(storage: Storage, key: string, body: string) {
  const aside = asideKeys(storage, key);
  if (!aside.length) return [];
  const others = new Map<string, Draft>();
  for (const source of [key, ...aside]) {
    const draft = loadDraft(storage, source);
    if (draft?.body && draft.body !== body) others.set(draft.body, draft);
  }
  return [...others.values()].sort((a, b) =>
    b.savedAt.localeCompare(a.savedAt),
  );
}
/**
 * Removes the texts in `bodies` and the one set aside by `tab`. Another tab may
 * have saved a newer text than the one in `bodies`, which stays.
 */
export function clearAsideDrafts(
  storage: Storage,
  key: string,
  bodies: readonly string[],
  tab: string,
) {
  for (const aside of asideKeys(storage, key)) {
    const draft = loadDraft(storage, aside);
    if (draft && (draft.tab === tab || bodies.includes(draft.body)))
      storage.removeItem(aside);
  }
}
