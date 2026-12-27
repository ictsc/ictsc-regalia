<script setup lang="ts">
import { computed } from "vue";
import type { ContestClock } from "~/features/schedule/clock";

/** The time left, large enough to be in view without looking for it. */
const props = defineProps<{ clock: ContestClock; demo: boolean }>();

/** Where a long name may break, so that it takes two short lines. */
const phrases: Record<string, string[]> = {
  本日の残り時間: ["本日の", "残り時間"],
  本日の競技時間: ["本日の", "競技時間"],
  次の競技開始まで: ["次の競技", "開始まで"],
  競技終了まで: ["競技終了", "まで"],
  デモモード: ["デモ", "モード"],
};
const nameParts = computed(
  () => phrases[props.clock.name] ?? [props.clock.name],
);
const label = computed(() => {
  const { name, text, seconds, until } = props.clock;
  const left = seconds ? `${text}:${seconds}` : text;
  return `${name} ${left}${until ? `、〜${until}` : ""}（スケジュールを見る）`;
});
</script>
<template>
  <NuxtLink
    class="competition-clock"
    :class="{
      'is-last-call': clock.lastCall,
      'is-final': clock.finalMinute,
    }"
    to="/schedule"
    :aria-label="label"
    title="スケジュールを見る"
  >
    <span class="clock-name" :class="{ 'is-demo': demo }"
      ><template v-for="(part, index) in nameParts" :key="part"
        ><wbr v-if="index" />{{ part }}</template
      ></span
    >
    <time class="clock-left">{{ clock.text }}</time>
    <!-- A date takes two lines, to keep the clock within its two columns. -->
    <span class="clock-side"
      ><span v-if="clock.seconds" class="clock-seconds">{{
        clock.seconds
      }}</span
      ><span
        v-if="clock.until"
        class="clock-until"
        :class="{ 'is-stacked': clock.until.includes(' ') }"
        >〜&NoBreak;{{ clock.until }}</span
      ></span
    >
  </NuxtLink>
</template>
<style scoped>
.competition-clock {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  color: var(--ink);
  text-decoration: none;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
.clock-name {
  width: min-content;
  font-size: var(--type-caption);
  font-weight: 600;
  line-height: var(--leading-caption);
  text-align: right;
  white-space: normal;
  word-break: keep-all;
}
.clock-name.is-demo {
  color: var(--accent);
  font-weight: 700;
}
.clock-left {
  font-family: var(--mono);
  font-size: var(--type-title);
  font-weight: 500;
  line-height: var(--leading-title);
  letter-spacing: -0.04em;
}
.clock-side {
  display: grid;
  margin-left: -4px;
  font-size: var(--type-caption);
  line-height: var(--leading-caption);
}
.clock-seconds {
  font-family: var(--mono);
  font-size: var(--type-body);
  line-height: var(--leading-caption);
}
.clock-until.is-stacked {
  width: min-content;
  white-space: normal;
  word-break: keep-all;
}
/* A filled block as well as red and bold: the change is one of shape too. */
.is-last-call .clock-left {
  margin-inline: -4px;
  padding-inline: 4px;
  background: var(--accent);
  color: var(--accent-interactive-text);
  font-weight: 700;
}
.is-last-call .clock-seconds {
  color: var(--accent);
  font-weight: 700;
}
.competition-clock:hover .clock-left,
.competition-clock:focus-visible .clock-left {
  text-decoration: underline;
  text-underline-offset: 4px;
}
/* A phone has the name over the time, and counts seconds only when they are
   all that is left. */
@media (max-width: 760px) {
  .competition-clock {
    flex-direction: column;
    align-items: flex-end;
    justify-content: center;
    gap: 0;
  }
  .clock-name {
    width: auto;
    white-space: nowrap;
  }
  .clock-left {
    line-height: 32px;
  }
  .clock-until,
  .competition-clock:not(.is-final) .clock-side {
    display: none;
  }
  .competition-clock.is-final {
    display: grid;
    grid-template-columns: auto auto;
    justify-content: end;
    align-content: center;
    align-items: baseline;
    column-gap: 4px;
  }
  .is-final .clock-name {
    grid-column: 1 / -1;
    justify-self: end;
  }
  .is-final .clock-side {
    margin: 0;
  }
}
</style>
