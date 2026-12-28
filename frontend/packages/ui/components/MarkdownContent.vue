<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { addCopyButtons, copyCode } from "../code-copy";
import { renderMarkdown, type ImageUrl } from "../markdown";
import { renderDiagrams } from "../mermaid";
import { fitTablesToGrid } from "../table-grid";
import { fitDiagramsToFields } from "../figure-field";
import { snapToBaseline } from "../baseline";
import { justifyParagraphs } from "../justify";
import ImageViewer from "./ImageViewer.vue";
const props = defineProps<{
  source: string;
  /** Overrides how /images/<file> is served, e.g. for a past content commit. */
  imageUrl?: ImageUrl;
  /**
   * Written by contestants (answers, profiles): images from other hosts are
   * shown as their URL instead of being loaded in the reader's browser.
   */
  blockExternalImages?: boolean;
  /** Draws ```mermaid blocks as diagrams (problems and answers). */
  diagrams?: boolean;
}>();
/** The content is in the page; diagrams and images may still arrive. */
const emit = defineEmits<{ rendered: [] }>();
// Two roots (the content and the image viewer): attributes go on the content.
defineOptions({ inheritAttrs: false });
const html = ref("");
const failed = ref(false);
const root = ref<HTMLElement | null>(null);
const viewer = ref<InstanceType<typeof ImageViewer> | null>(null);
const copyTimers = new Set<ReturnType<typeof setTimeout>>();

watch(
  () =>
    [
      props.source,
      props.imageUrl,
      props.blockExternalImages,
      props.diagrams,
    ] as const,
  async ([source, imageUrl, blockExternalImages, diagrams], _, onCleanup) => {
    let active = true;
    onCleanup(() => {
      active = false;
    });
    try {
      const result = await renderMarkdown(source, {
        imageUrl,
        blockExternalImages,
        mermaid: diagrams,
      });
      if (active) {
        html.value = result;
        failed.value = false;
      }
    } catch {
      if (active) failed.value = true;
    }
  },
  { immediate: true },
);
function drawDiagrams() {
  // A diagram that cannot be drawn keeps showing its source.
  const target = root.value;
  if (props.diagrams && target)
    renderDiagrams(target)
      .then(() => {
        fitDiagramsToFields(target);
        snapToBaseline(target);
      })
      .catch(() => undefined);
}
// v-html replaces the code blocks on every render, so add the buttons and
// draw the diagrams again.
watch(
  html,
  () =>
    nextTick(() => {
      if (!root.value) return;
      addCopyButtons(root.value);
      drawDiagrams();
      fitTables();
      emit("rendered");
    }),
  { flush: "post" },
);
// Table columns take whole grid columns and every block keeps to the text
// lines, and text ends on the column's edge; all change with the page width, once the web fonts load and when
// an image arrives.
function fitTables() {
  if (!root.value) return;
  fitTablesToGrid(root.value);
  snapToBaseline(root.value);
  justifyParagraphs(root.value);
}
function onLoad(event: Event) {
  if (event.target instanceof HTMLImageElement) fitTables();
}
let resizeObserver: ResizeObserver | undefined;
// Diagrams are drawn in the theme's colors, so redraw them when it changes.
let themeObserver: MutationObserver | undefined;
onMounted(() => {
  themeObserver = new MutationObserver(drawDiagrams);
  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });
  // The page's columns follow <main>; the text itself also changes width on
  // its own, when the answer field beside it is dragged wider. Only a change
  // of width counts: the height changes that snapping itself causes must not
  // start it again.
  const widths = new Map<Element, number>();
  // Without layout, as in unit tests, there is nothing to watch.
  if ("ResizeObserver" in window) {
    resizeObserver = new ResizeObserver((entries) => {
      let changed = false;
      for (const { target, contentRect } of entries) {
        if (widths.get(target) === contentRect.width) continue;
        widths.set(target, contentRect.width);
        changed = true;
      }
      if (changed) fitTables();
    });
    for (const element of [root.value, root.value?.closest("main")])
      if (element) resizeObserver.observe(element);
  }
  // Images do not bubble their load event; listen while it is captured.
  root.value?.addEventListener("load", onLoad, true);
  document.fonts?.ready.then(fitTables).catch(() => undefined);
  // A web font's files load only once text needs them, so some arrive after
  // fonts.ready has settled.
  document.fonts?.addEventListener?.("loadingdone", fitTables);
});

/** Copy buttons and images live in v-html, so clicks are handled here. */
async function onClick(event: MouseEvent) {
  const target = event.target as Element;
  const button = target.closest<HTMLButtonElement>(".code-copy");
  if (button) {
    const timer = await copyCode(button);
    if (timer) copyTimers.add(timer);
    return;
  }
  const diagram = target.closest<SVGSVGElement>(".mermaid-output svg");
  if (diagram) {
    await viewer.value?.openDiagram(diagram, "図の拡大表示");
    return;
  }
  // Images inside links keep following the link.
  if (target instanceof HTMLImageElement && !target.closest("a"))
    await viewer.value?.open(target.currentSrc || target.src, target.alt);
}

onBeforeUnmount(() => {
  themeObserver?.disconnect();
  resizeObserver?.disconnect();
  root.value?.removeEventListener("load", onLoad, true);
  document.fonts?.removeEventListener?.("loadingdone", fitTables);
  for (const timer of copyTimers) clearTimeout(timer);
});
</script>
<template>
  <pre v-if="failed" v-bind="$attrs">{{ source }}</pre>
  <!-- HTML is sanitized before math and syntax highlighting. -->
  <div
    v-else
    v-bind="$attrs"
    ref="root"
    class="markdown"
    @click="onClick"
    v-html="html"
  />
  <ImageViewer ref="viewer" />
</template>
