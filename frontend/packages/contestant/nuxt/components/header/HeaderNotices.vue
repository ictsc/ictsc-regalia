<script setup lang="ts">
import { computed } from "vue";
import UiIcon from "@ictsc/ui/components/UiIcon.vue";
import PopoverMenu from "~/components/PopoverMenu.vue";
import type { WebPushState } from "~/composables/useWebPush";
import type { Notice } from "~/features/models";

const props = defineProps<{
  notices: Notice[];
  unreadSlugs: readonly string[];
  push: WebPushState;
  routeKey?: string;
}>();
defineEmits<{ enablePush: []; disablePush: [] }>();

/** The newest few; the rest are on the notices' own page. */
const shown = computed(() =>
  [...props.notices]
    .sort((a, b) => Date.parse(b.effectiveFrom) - Date.parse(a.effectiveFrom))
    .slice(0, 5),
);
const date = new Intl.DateTimeFormat("ja-JP", {
  timeZone: "Asia/Tokyo",
  month: "numeric",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

const subscribed = computed(() => props.push.status === "subscribed");
const pushNote = computed(() => {
  const { push } = props;
  if (subscribed.value) return "このブラウザで受け取ります";
  if (!push.supported) return "このブラウザでは使えません";
  if (push.denied) return "ブラウザの設定で止められています";
  if (push.serverEnabled === false) return "運営側の準備ができていません";
  if (push.status === "unconfirmed")
    return "登録を確かめられません。もう一度オンにしてください";
  return "新しいお知らせを受け取れます";
});
const pushDisabled = computed(
  () =>
    props.push.busy ||
    (!subscribed.value &&
      (!props.push.supported ||
        props.push.denied ||
        !props.push.serverEnabled)),
);
</script>
<template>
  <PopoverMenu
    class="header-notices"
    :label="
      unreadSlugs.length ? `お知らせ、未読${unreadSlugs.length}件` : 'お知らせ'
    "
    :route-key="routeKey"
  >
    <template #trigger
      ><UiIcon name="bell" /><span
        v-if="unreadSlugs.length"
        class="notification-dot"
        aria-hidden="true"
      />
    </template>
    <section class="popover-section">
      <h2 class="popover-heading">お知らせ</h2>
      <NuxtLink
        v-for="notice in shown"
        :key="notice.slug"
        class="popover-row notice-row"
        :class="{ 'is-unread': unreadSlugs.includes(notice.slug) }"
        :to="`/announces/${notice.slug}`"
        ><span class="notice-mark"
          ><span v-if="unreadSlugs.includes(notice.slug)"
            ><span class="notification-dot" aria-hidden="true" /><span
              class="visually-hidden"
              >未読</span
            ></span
          ></span
        ><span
          >{{ notice.title
          }}<small>{{
            date.format(Date.parse(notice.effectiveFrom))
          }}</small></span
        ></NuxtLink
      >
      <p v-if="!shown.length" class="popover-row">まだお知らせはありません</p>
      <NuxtLink class="popover-row notice-all" to="/announces"
        >お知らせをすべて読む</NuxtLink
      >
    </section>
    <section class="popover-section">
      <button
        type="button"
        class="popover-row push-switch"
        role="switch"
        :aria-checked="subscribed"
        :disabled="pushDisabled"
        @click="subscribed ? $emit('disablePush') : $emit('enablePush')"
      >
        <span class="push-text"
          >ブラウザの通知<small>{{ pushNote }}</small></span
        ><b aria-hidden="true">{{ subscribed ? "オン" : "オフ" }}</b>
      </button>
      <button
        v-if="push.status === 'unconfirmed'"
        type="button"
        class="popover-row notice-all"
        :disabled="push.busy"
        @click="$emit('disablePush')"
      >
        通知の登録を取り消す
      </button>
      <p v-if="push.error" class="popover-row push-error" role="alert">
        {{ String(push.error) }}
      </p>
    </section>
  </PopoverMenu>
</template>
<style scoped>
.popover-trigger .notification-dot {
  position: absolute;
  top: 8px;
  right: 8px;
}
.notice-row {
  align-items: baseline;
}
.notice-mark {
  flex: none;
  width: 8px;
}
.notice-mark .notification-dot {
  display: block;
}
.is-unread {
  font-weight: 700;
}
.notice-all {
  text-decoration: underline;
  text-underline-offset: 4px;
}
.push-switch {
  justify-content: space-between;
}
.push-switch:disabled b {
  color: var(--disabled);
}
.push-error {
  color: var(--accent);
  font-size: var(--type-caption);
}
</style>
