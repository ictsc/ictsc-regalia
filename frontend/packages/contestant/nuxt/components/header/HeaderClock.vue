<script setup lang="ts">
import { computed, resolveComponent } from "vue";
import PopoverMenu from "~/components/PopoverMenu.vue";
import type { ContestClock, ContestEvent } from "~/features/schedule/clock";

/**
 * The time left, large enough to be in view without looking for it. The part
 * of the day stands before it like the row of a wheel, its neighbors fading
 * out above and below; pressing it tells what comes next.
 */
const props = defineProps<{
  clock: ContestClock;
  events: ContestEvent[];
  routeKey?: string;
}>();
const NuxtLink = resolveComponent("NuxtLink");
const label = computed(() => {
  const { name, text, seconds, until } = props.clock;
  const left = seconds ? `${text}:${seconds}` : text;
  return `${name}、残り ${left}${until ? `、〜${until}` : ""}`;
});
</script>
<template>
  <PopoverMenu
    class="competition-clock"
    :class="{
      'is-last-call': clock.lastCall,
      'is-final': clock.finalMinute,
    }"
    :label="label"
    title="この先の予定"
    centered
    :route-key="routeKey"
  >
    <template #trigger>
      <span class="clock-part"
        ><span>{{ clock.before }}</span
        ><b>{{ clock.name }}</b
        ><span>{{ clock.after }}</span></span
      >
      <time class="clock-left">{{ clock.text }}</time>
      <!-- Days away there are no seconds; the date takes their line. -->
      <span class="clock-side"
        ><span v-if="clock.seconds" class="clock-seconds">{{
          clock.seconds
        }}</span
        ><span v-if="clock.until" class="clock-until"
          >〜&NoBreak;{{ clock.until }}</span
        ></span
      >
    </template>
    <section class="popover-section">
      <h2 class="popover-heading">この先の予定</h2>
      <component
        :is="event.to ? NuxtLink : 'p'"
        v-for="event in events"
        :key="event.key"
        class="popover-row clock-event"
        :to="event.to"
        ><time>{{ event.time }}</time
        ><span
          >{{ event.what }}<small>{{ event.verb }}</small></span
        ><span>{{ event.wait }}</span></component
      >
      <p v-if="!events.length" class="popover-row">この先の予定はありません</p>
      <NuxtLink class="popover-row clock-schedule" to="/guide"
        >スケジュールを見る</NuxtLink
      >
    </section>
  </PopoverMenu>
</template>
<style scoped>
.competition-clock {
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.competition-clock > :deep(.popover-trigger) {
  display: flex;
  align-items: center;
  gap: 12px;
  width: auto;
  height: calc(var(--header-height) - 1px);
}
/* Three lines, of which the bar shows the middle one whole. */
.clock-part {
  display: grid;
  grid-template-rows: repeat(3, 20px);
  align-content: center;
  justify-items: end;
  min-width: 48px;
  height: 100%;
  overflow: hidden;
  font-size: var(--type-caption);
  line-height: 20px;
  mask-image: linear-gradient(transparent, #000 40%, #000 60%, transparent);
}
.clock-part b {
  font-size: var(--type-body);
  font-weight: 700;
}
.clock-left {
  font-size: var(--type-title);
  font-weight: 600;
  line-height: var(--leading-title);
  letter-spacing: -0.03em;
}
.clock-side {
  display: grid;
  min-width: 48px;
  margin-left: -4px;
  font-size: var(--type-caption);
  line-height: var(--leading-caption);
}
.clock-seconds {
  font-size: var(--type-body);
  font-weight: 600;
  line-height: 24px;
}
/* A filled block as well as red and bold: the change is one of shape too. */
.is-last-call .clock-left {
  margin-inline: -4px;
  padding-inline: 4px;
  background: var(--accent);
  color: var(--accent-interactive-text);
  font-weight: 700;
}
.is-last-call .clock-side {
  margin-left: 0;
}
.is-last-call .clock-seconds {
  color: var(--accent);
  font-weight: 700;
}
.clock-event {
  display: grid;
  grid-template-columns: minmax(48px, auto) minmax(0, 1fr) auto;
  align-items: baseline;
  column-gap: 16px;
  white-space: normal;
}
.clock-schedule {
  text-decoration: underline;
  text-underline-offset: 4px;
}
/* A phone shows the part and the time left; the seconds only count when they
   are all that is left. */
@media (max-width: 760px) {
  .competition-clock > :deep(.popover-trigger) {
    gap: 8px;
  }
  .clock-until,
  .competition-clock:not(.is-final) .clock-side {
    display: none;
  }
  .clock-side {
    min-width: 0;
  }
}
@media (max-width: 374px) {
  .competition-clock > :deep(.popover-trigger) {
    gap: 4px;
  }
}
</style>
