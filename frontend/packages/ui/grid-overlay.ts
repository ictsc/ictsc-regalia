import { readonly, ref } from "vue";

// Shows the page's columns over the page, to check and explain the grid.
// Turn it on with Shift+G or ?grid=1 in the URL, off with Shift+G or
// ?grid=0. The choice is kept for the browser until it is turned off.

const storageKey = "ictsc/grid-overlay";
const visible = ref(false);
let initialized = false;

/** ?grid=1 (or ?grid) turns the overlay on, ?grid=0 off; else undefined. */
export function gridOverlayFromQuery(search: string): boolean | undefined {
  const value = new URLSearchParams(search).get("grid");
  if (value === null) return undefined;
  return value !== "0" && value !== "false";
}

/** Shift+G toggles, unless the key is typed into a field. */
export function isGridToggleKey(event: {
  key: string;
  shiftKey: boolean;
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
  target: EventTarget | null;
}): boolean {
  if (event.key !== "G" || !event.shiftKey) return false;
  if (event.ctrlKey || event.metaKey || event.altKey) return false;
  const target = event.target as HTMLElement | null;
  if (!target || typeof target.closest !== "function") return true;
  return !target.closest("input, textarea, select, [contenteditable]");
}

function setVisible(value: boolean) {
  visible.value = value;
  if (value) localStorage.setItem(storageKey, "1");
  else localStorage.removeItem(storageKey);
}

export function initializeGridOverlay() {
  if (initialized || typeof window === "undefined") return;
  initialized = true;
  const fromQuery = gridOverlayFromQuery(window.location.search);
  if (fromQuery === undefined)
    visible.value = !!localStorage.getItem(storageKey);
  else setVisible(fromQuery);
  window.addEventListener("keydown", (event) => {
    if (!isGridToggleKey(event)) return;
    event.preventDefault();
    setVisible(!visible.value);
  });
}

export function useGridOverlay() {
  return {
    visible: readonly(visible),
    toggle: () => setVisible(!visible.value),
  };
}
