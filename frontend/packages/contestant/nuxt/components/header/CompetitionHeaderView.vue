<script setup lang="ts">
import { computed } from "vue";
import BrandLogo from "@ictsc/ui/components/BrandLogo.vue";
import UiIcon from "@ictsc/ui/components/UiIcon.vue";
import HeaderClock from "~/components/header/HeaderClock.vue";
import HeaderNotices from "~/components/header/HeaderNotices.vue";
import HeaderSettings from "~/components/header/HeaderSettings.vue";
import type { WebPushState } from "~/composables/useWebPush";
import type { Notice } from "~/features/models";
import type { ContestClock, ContestEvent } from "~/features/schedule/clock";

/**
 * The same bar on every page: where to go on the left, the time in the
 * middle, the notices and the settings on the right.
 */
const props = defineProps<{
  clock: ContestClock;
  events: ContestEvent[];
  /** The own team's rank; left out while results are hidden. */
  ownRank?: number;
  notices: Notice[];
  unreadSlugs: readonly string[];
  push: WebPushState;
  signingOut?: boolean;
  signOutError?: string;
  teamName?: string;
  /** The current path: marks the menu and closes what is open. */
  routeKey: string;
}>();
const emit = defineEmits<{
  enablePush: [];
  disablePush: [];
  signOut: [];
}>();

const menu = [
  { to: "/problems", label: "問題", icon: "problems", also: ["/activity"] },
  { to: "/ranking", label: "順位表", icon: "ranking", also: [] },
  { to: "/guide", label: "大会案内", icon: "guide", also: [] },
] as const;
const current = computed(
  () =>
    menu.find(({ to, also }) =>
      [to, ...also].some((path) => props.routeKey.startsWith(path)),
    )?.to,
);
</script>
<template>
  <header class="competition-header">
    <div class="header-bar">
      <NuxtLink
        class="brand"
        to="/problems"
        aria-label="ICTSC 2026 REGALIA ホーム"
      >
        <BrandLogo />
      </NuxtLink>
      <nav class="header-menu" aria-label="メインメニュー">
        <NuxtLink
          v-for="item in menu"
          :key="item.to"
          :class="{ 'is-current': item.to === current }"
          :to="item.to"
          ><UiIcon :name="item.icon" /><span>{{ item.label }}</span
          ><small v-if="item.to === '/ranking' && ownRank" class="header-rank"
            ><span class="visually-hidden">自チームは</span
            >{{ ownRank }}位</small
          ></NuxtLink
        >
      </nav>
      <HeaderClock :clock="clock" :events="events" :route-key="routeKey" />
      <div class="header-tools">
        <HeaderNotices
          :notices="notices"
          :unread-slugs="unreadSlugs"
          :push="push"
          :route-key="routeKey"
          @enable-push="emit('enablePush')"
          @disable-push="emit('disablePush')"
        />
        <HeaderSettings
          :team-name="teamName"
          :signing-out="signingOut"
          :sign-out-error="signOutError"
          :route-key="routeKey"
          @sign-out="emit('signOut')"
        />
      </div>
    </div>
  </header>
</template>
