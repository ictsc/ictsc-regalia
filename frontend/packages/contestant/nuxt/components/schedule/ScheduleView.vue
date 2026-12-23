<script setup lang="ts">
import { computed } from "vue";
import RequestState from "@ictsc/ui/components/RequestState.vue";
import type { ScheduleEntry } from "~/features/models";
import {
  scheduleEntryState,
  scheduleEntryStateLabels,
  sortedScheduleEntries,
} from "~/features/schedule/entries";

const props = defineProps<{
  entries?: ScheduleEntry[];
  now: number;
  pending?: boolean;
  error?: unknown;
}>();
defineEmits<{ retry: [] }>();

const rows = computed(() =>
  sortedScheduleEntries(props.entries ?? []).map((entry) => ({
    entry,
    state: scheduleEntryState(entry, props.now),
  })),
);
const format = (iso: string) =>
  new Date(iso).toLocaleString("ja-JP", {
    timeZone: "Asia/Tokyo",
    month: "numeric",
    day: "numeric",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
</script>
<template>
  <header class="linked-page-heading">
    <h1 class="page-title">スケジュール</h1>
    <p>競技時間（日本時間）</p>
  </header>
  <RequestState :error="error" :pending="pending" @retry="$emit('retry')"
    ><div class="table-scroll schedule-table">
      <table class="data-table">
        <thead>
          <tr>
            <th>枠</th>
            <th>開始</th>
            <th>終了</th>
            <th>状態</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="{ entry, state } in rows"
            :key="entry.name"
            :class="{ 'is-running': state === 'running' }"
          >
            <td data-label="枠">{{ entry.name }}</td>
            <td class="numeric" data-label="開始">
              <time :datetime="entry.startAt">{{ format(entry.startAt) }}</time>
            </td>
            <td class="numeric" data-label="終了">
              <time :datetime="entry.endAt">{{ format(entry.endAt) }}</time>
            </td>
            <td data-label="状態">
              <span class="schedule-state" :class="`is-${state}`">{{
                scheduleEntryStateLabels[state]
              }}</span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <p v-if="!rows.length">
      スケジュールはまだ公開されていません。
    </p></RequestState
  >
</template>
<style scoped>
/* The slot takes columns 1-2, start and end three columns each and the
   state the rest. A cell's half gutter of padding puts its text on the
   column line. */
@media (min-width: 761px) {
  .schedule-table :deep(.data-table) {
    table-layout: fixed;
  }
  .schedule-table th:nth-child(1) {
    width: calc(var(--span-2) + var(--grid-gutter) / 2);
  }
  .schedule-table th:nth-child(2),
  .schedule-table th:nth-child(3) {
    width: calc(var(--span-3) + var(--grid-gutter));
  }
}
/* On eight columns every field takes two. */
@media (max-width: 1000px) and (min-width: 761px) {
  .schedule-table th:nth-child(2),
  .schedule-table th:nth-child(3) {
    width: calc(var(--span-2) + var(--grid-gutter));
  }
}
/* The running slot is bold as well as labelled, not marked by color. */
.schedule-table tr.is-running td {
  font-weight: 700;
}
.schedule-state {
  /* A line of its own height, so the smaller type does not stretch the row. */
  display: inline-block;
  vertical-align: top;
  font-size: var(--type-caption);
  font-weight: 600;
}
.schedule-state.is-running {
  color: var(--accent);
}
.schedule-state.is-ended {
  color: var(--muted);
}
</style>
