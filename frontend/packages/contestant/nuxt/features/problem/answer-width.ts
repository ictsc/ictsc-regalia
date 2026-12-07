/** Narrowest answer panel; matches the default width on mid-size screens. */
export const minAnswerWidth = 360;
/** Problem text keeps at least this much room next to a wide answer panel. */
export const minReadingWidth = 320;
export const answerWidthStorageKey = "regalia/answer-width";

/** Keeps a requested answer panel width between both minimums. */
export function clampAnswerWidth(width: number, gridWidth: number): number {
  const max = Math.max(minAnswerWidth, gridWidth - minReadingWidth);
  return Math.round(Math.min(Math.max(width, minAnswerWidth), max));
}

export function loadAnswerWidth(storage: Storage): number | undefined {
  const value = Number(storage.getItem(answerWidthStorageKey));
  return Number.isFinite(value) && value >= minAnswerWidth ? value : undefined;
}

export function saveAnswerWidth(storage: Storage, width: number | undefined) {
  if (width == null) storage.removeItem(answerWidthStorageKey);
  else storage.setItem(answerWidthStorageKey, String(width));
}

/** Shortest answer field; matches the editor's CSS min-height. */
export const minAnswerHeight = 250;
/** The preview caps at 70vh, so the editor does too. */
export const answerHeightVh = 0.7;
export const answerHeightStorageKey = "regalia/answer-height";

/** Keeps a requested answer field height between the minimum and the cap. */
export function clampAnswerHeight(
  height: number,
  viewportHeight = typeof window === "undefined"
    ? Number.POSITIVE_INFINITY
    : window.innerHeight,
): number {
  const max = Math.max(minAnswerHeight, viewportHeight * answerHeightVh);
  return Math.round(Math.min(Math.max(height, minAnswerHeight), max));
}

export function loadAnswerHeight(storage: Storage): number | undefined {
  const value = Number(storage.getItem(answerHeightStorageKey));
  return Number.isFinite(value) && value >= minAnswerHeight ? value : undefined;
}

export function saveAnswerHeight(
  storage: Storage,
  height: number | undefined,
) {
  if (height == null) storage.removeItem(answerHeightStorageKey);
  else storage.setItem(answerHeightStorageKey, String(height));
}
