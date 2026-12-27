/** tab は書いたタブ。ページを開くたびに変わる。 */
export type Draft = { body: string; savedAt: string; tab: string };
export function draftKey(name: string, team: number, problem: string) {
  return `regalia/draft/v1/${encodeURIComponent(name)}/${team}/${encodeURIComponent(problem)}`;
}
export function loadDraft(
  storage: Pick<Storage, "getItem">,
  key: string,
): Draft | null {
  const raw = storage.getItem(key);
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
  };
}
export function saveDraft(
  storage: Pick<Storage, "setItem">,
  key: string,
  body: string,
  tab: string,
): Draft {
  const draft = { body, savedAt: new Date().toISOString(), tab };
  storage.setItem(key, JSON.stringify(draft));
  return draft;
}

/**
 * Drafts that another tab replaced are set aside under the draft's own key,
 * one per tab, until the contestant chooses which text to keep.
 */
const asidePrefix = (key: string) => `${key}/`;
export function isAsideKey(key: string, candidate: string) {
  return candidate.startsWith(asidePrefix(key));
}
export function setAsideDraft(
  storage: Pick<Storage, "setItem">,
  key: string,
  draft: Draft,
) {
  storage.setItem(asidePrefix(key) + draft.tab, JSON.stringify(draft));
}
function asideKeys(storage: Storage, key: string) {
  return Object.keys(storage).filter((other) => isAsideKey(key, other));
}
/** The saved texts of other tabs that differ from `body`, newest first. */
export function otherDrafts(
  storage: Storage,
  key: string,
  { body, tab }: Pick<Draft, "body" | "tab">,
) {
  const aside = asideKeys(storage, key);
  if (!aside.length) return [];
  const others = new Map<string, Draft>();
  for (const source of [key, ...aside]) {
    const draft = loadDraft(storage, source);
    if (draft?.body && draft.body !== body && draft.tab !== tab)
      others.set(draft.body, draft);
  }
  return [...others.values()].sort((a, b) =>
    b.savedAt.localeCompare(a.savedAt),
  );
}
export function clearAsideDrafts(storage: Storage, key: string) {
  for (const aside of asideKeys(storage, key)) storage.removeItem(aside);
}
