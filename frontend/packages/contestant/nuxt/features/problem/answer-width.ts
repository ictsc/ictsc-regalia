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
export const minAnswerHeight = 240;
/** The preview caps at 70vh, so the editor does too. */
export const answerHeightVh = 0.7;
export const answerHeightStorageKey = "regalia/answer-height";

/** Shortest log composer field; matches its CSS min-height. */
export const minLogHeight = 160;
/** The log composer caps at 50vh. */
export const logHeightVh = 0.5;
export const logHeightStorageKey = "regalia/log-height";

const heightModule = 8;

/**
 * Keeps a requested field height between the minimum and the viewport cap,
 * in whole 8px modules so what follows the field stays on the page's grid.
 */
export function clampFieldHeight(
  height: number,
  viewportHeight = typeof window === "undefined"
    ? Number.POSITIVE_INFINITY
    : window.innerHeight,
  minHeight: number = minAnswerHeight,
  maxHeightVh: number = answerHeightVh,
): number {
  const max = Math.max(minHeight, viewportHeight * maxHeightVh);
  return (
    Math.floor(Math.min(Math.max(height, minHeight), max) / heightModule) *
    heightModule
  );
}

export function loadAnswerHeight(storage: Storage): number | undefined {
  const value = Number(storage.getItem(answerHeightStorageKey));
  return Number.isFinite(value) && value >= minAnswerHeight ? value : undefined;
}

export function saveAnswerHeight(storage: Storage, height: number | undefined) {
  if (height == null) storage.removeItem(answerHeightStorageKey);
  else storage.setItem(answerHeightStorageKey, String(height));
}

export function loadLogHeight(storage: Storage): number | undefined {
  const value = Number(storage.getItem(logHeightStorageKey));
  return Number.isFinite(value) && value >= minLogHeight ? value : undefined;
}

export function saveLogHeight(storage: Storage, height: number | undefined) {
  if (height == null) storage.removeItem(logHeightStorageKey);
  else storage.setItem(logHeightStorageKey, String(height));
}
