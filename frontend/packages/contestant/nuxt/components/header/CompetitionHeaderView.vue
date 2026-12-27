<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from "vue";
import BrandLogo from "@ictsc/ui/components/BrandLogo.vue";
import ThemeToggle from "@ictsc/ui/components/ThemeToggle.vue";
import type { HeaderRankingItem } from "~/features/ranking";
import {
  rankingPreviewStates,
  type RankingPreviewState,
} from "~/features/ranking-preview";

const props = defineProps<{
  /** Simplified header used on problem detail pages. */
  compact: boolean;
  rankingItems: HeaderRankingItem[];
  /** Secondary qualifier mode never shows the ranking in the top bar. */
  rankingHidden?: boolean;
  ownTeamCode?: number;
  maxScore: number;
  clock: { label: string; text: string };
  demoMode: boolean;
  hasUnreadNotices: boolean;
  teamName?: string;
  /** Closes the mobile menu whenever it changes. */
  routeKey: string;
  /** Demo mode: right-clicking the ranking picks the state it shows. */
  rankingMenu?: boolean;
  rankingPreview?: RankingPreviewState;
}>();
const emit = defineEmits<{
  "update:rankingPreview": [state: RankingPreviewState];
}>();

const menu = ref<{ x: number; y: number } | undefined>();
const menuElement = ref<HTMLElement | null>(null);
function openMenu(event: MouseEvent) {
  if (!props.rankingMenu) return;
  // Links and buttons keep the browser's own menu (open in a new tab...).
  if ((event.target as Element).closest("a, button")) return;
  event.preventDefault();
  const target = event.currentTarget as HTMLElement;
  // The context-menu key reports no pointer position; open under the ranking.
  const box = target.getBoundingClientRect();
  menu.value =
    event.clientX || event.clientY
      ? { x: event.clientX, y: event.clientY }
      : { x: box.left, y: box.bottom };
  requestAnimationFrame(() =>
    menuElement.value
      ?.querySelector<HTMLElement>("[aria-checked=true]")
      ?.focus(),
  );
}
function closeMenu() {
  menu.value = undefined;
}
function choose(state: RankingPreviewState) {
  emit("update:rankingPreview", state);
  closeMenu();
}
function onPointerDown(event: PointerEvent) {
  if (menu.value && !menuElement.value?.contains(event.target as Node))
    closeMenu();
}
function onKeyDown(event: KeyboardEvent) {
  if (menu.value && event.key === "Escape") closeMenu();
}
if (typeof document !== "undefined") {
  document.addEventListener("pointerdown", onPointerDown, true);
  document.addEventListener("keydown", onKeyDown);
}
onBeforeUnmount(() => {
  document.removeEventListener("pointerdown", onPointerDown, true);
  document.removeEventListener("keydown", onKeyDown);
});

const mobileMenu = ref<HTMLDetailsElement | null>(null);
watch(
  () => props.routeKey,
  () => {
    if (mobileMenu.value) mobileMenu.value.open = false;
  },
);
</script>
<template>
  <header
    class="competition-header"
    :class="{ 'simple-header-version': compact }"
  >
    <NuxtLink
      class="brand"
      to="/problems"
      aria-label="ICTSC 2026 REGALIA ホーム"
    >
      <BrandLogo />
    </NuxtLink>
    <div
      v-if="!compact"
      class="header-performance"
      :tabindex="rankingMenu ? 0 : undefined"
      :title="rankingMenu ? '右クリックで順位の表示を切り替え' : undefined"
      @contextmenu="openMenu"
    >
      <div v-if="!rankingHidden" class="header-ranking" aria-label="現在の順位">
        <small class="header-ranking-label">順位</small>
        <span class="header-neighbors">
          <template
            v-for="item in rankingItems"
            :key="
              item.kind === 'rank'
                ? `rank-${item.entry.teamCode}`
                : `tie-${item.rank}`
            "
          >
            <span v-if="item.kind === 'tie'" class="is-tie">
              <small>同率チームあり</small>
              <b>{{ item.count }}チーム同率</b>
            </span>
            <span
              v-else
              :class="{ 'is-team': item.entry.teamCode === ownTeamCode }"
            >
              <small>{{ item.entry.rank }}位</small>
              <b>
                {{ item.entry.score.toLocaleString()
                }}<em v-if="item.entry.teamCode === ownTeamCode">
                  / {{ maxScore.toLocaleString() }}</em
                >
              </b>
            </span>
          </template>
        </span>
      </div>
      <nav class="header-account" aria-label="メインメニュー">
        <NuxtLink class="header-nav-primary" to="/problems">問題一覧</NuxtLink>
        <NuxtLink class="header-nav-primary" to="/activity">提出履歴</NuxtLink>
        <NuxtLink class="header-nav-primary" to="/ranking">順位表</NuxtLink>
        <NuxtLink
          class="header-nav-primary header-notifications"
          to="/announces"
          >通知<span v-if="hasUnreadNotices" class="notification-dot"
            ><span class="visually-hidden">未読の通知あり</span></span
          ></NuxtLink
        >
        <NuxtLink
          class="header-nav-secondary"
          to="/guide"
          active-class="is-current-section"
          >大会案内</NuxtLink
        >
        <NuxtLink class="header-nav-secondary" to="/profile"
          >プロフィール</NuxtLink
        >
        <ThemeToggle class="header-nav-secondary" />
      </nav>
    </div>
    <nav
      v-else
      class="simple-header-nav header-account"
      aria-label="メインメニュー"
    >
      <NuxtLink class="header-nav-primary" to="/problems">問題一覧</NuxtLink>
      <NuxtLink class="header-nav-primary" to="/activity">提出履歴</NuxtLink>
      <NuxtLink class="header-nav-primary" to="/ranking">順位表</NuxtLink>
      <NuxtLink class="header-nav-primary header-notifications" to="/announces"
        >通知<span v-if="hasUnreadNotices" class="notification-dot"
          ><span class="visually-hidden">未読の通知あり</span></span
        ></NuxtLink
      >
      <NuxtLink
        class="header-nav-secondary"
        to="/guide"
        active-class="is-current-section"
        >大会案内</NuxtLink
      >
      <NuxtLink class="header-nav-secondary" to="/profile"
        >プロフィール</NuxtLink
      >
      <ThemeToggle class="header-nav-secondary" />
    </nav>
    <NuxtLink
      class="competition-clock"
      to="/guide"
      :aria-label="`${clock.label} ${clock.text}（スケジュールを見る）`"
      title="スケジュールを見る"
    >
      <time>{{ clock.text }}</time
      ><span :class="{ 'is-demo': demoMode }">{{ clock.label }}</span>
    </NuxtLink>
    <details ref="mobileMenu" class="mobile-menu">
      <summary>
        <span aria-hidden="true" /><b class="visually-hidden">メニューを開く</b>
      </summary>
      <nav aria-label="モバイルメニュー">
        <span v-if="teamName" class="mobile-team-badge">{{ teamName }}</span
        ><NuxtLink class="mobile-menu-primary" to="/problems">問題一覧</NuxtLink
        ><NuxtLink class="mobile-menu-primary" to="/activity">提出履歴</NuxtLink
        ><NuxtLink class="mobile-menu-primary" to="/ranking">順位表</NuxtLink
        ><NuxtLink
          class="mobile-menu-primary mobile-notifications"
          to="/announces"
          >通知<span v-if="hasUnreadNotices" class="notification-dot"
            ><span class="visually-hidden">未読の通知あり</span></span
          ></NuxtLink
        ><NuxtLink to="/guide" active-class="is-current-section"
          >大会案内</NuxtLink
        ><NuxtLink to="/profile">プロフィール</NuxtLink>
        <ThemeToggle />
      </nav>
    </details>
    <div
      v-if="menu"
      ref="menuElement"
      class="header-ranking-menu"
      role="menu"
      aria-label="順位の表示"
      :style="{ left: `${menu.x}px`, top: `${menu.y}px` }"
    >
      <p class="header-ranking-menu-label" aria-hidden="true">順位の表示</p>
      <button
        v-for="(label, state) in rankingPreviewStates"
        :key="state"
        type="button"
        role="menuitemradio"
        :aria-checked="(rankingPreview ?? 'actual') === state"
        @click="choose(state)"
      >
        {{ label }}
      </button>
    </div>
  </header>
</template>
