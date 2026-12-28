<script setup lang="ts">
import CompetitionHeaderView from "~/components/header/CompetitionHeaderView.vue";
import { useReadAnnouncements } from "~/features/announce-read-status";
import { contestClock, upcomingEvents } from "~/features/schedule/clock";

const { data, refresh } = await useCompetition();
const { viewer } = useSession();
const route = useRoute();
const now = useClock();
const demoMode = useDemoMode();
const boundary = computed(
  () =>
    data.value?.schedule?.entries
      .flatMap((s) => [Date.parse(s.startAt), Date.parse(s.endAt)])
      .filter((t) => t > now.value)
      .sort((a, b) => a - b)[0],
);
let nextBoundary: number | undefined;
watch(now, (value) => {
  if (nextBoundary != null && value >= nextBoundary) {
    nextBoundary = undefined;
    void refresh();
  } else if (nextBoundary == null) nextBoundary = boundary.value;
});
const { getUnreadNotices } = useReadAnnouncements();
const unreadSlugs = computed(() =>
  getUnreadNotices(data.value?.notices ?? []).map((notice) => notice.slug),
);
const { state: push, enable: enablePush, disable: disablePush } = useWebPush();
const { signOut } = useSession();
const signingOut = ref(false);
const signOutError = ref("");
async function logout() {
  signingOut.value = true;
  signOutError.value = "";
  try {
    await signOut();
  } catch (e) {
    signOutError.value = e instanceof Error ? e.message : String(e);
  } finally {
    signingOut.value = false;
  }
}
const ownRank = computed(() => {
  if (data.value?.ranking.hidden || data.value?.schedule?.secondaryQualifier)
    return undefined;
  const team =
    viewer.value?.state === "CONTESTANT" ? viewer.value.team.code : undefined;
  return data.value?.ranking.ranking.find((r) => r.teamCode === team)?.rank;
});
const clock = computed(() => {
  // Keep the demo presentation independent of the schedule and page-load time.
  if (demoMode.value)
    return {
      name: "デモ",
      text: "2:00",
      seconds: "00",
      running: true,
      lastCall: false,
      finalMinute: false,
    };

  return contestClock(data.value?.schedule?.entries ?? [], now.value);
});
const events = computed(() =>
  upcomingEvents(
    data.value?.schedule?.entries ?? [],
    data.value?.problems ?? [],
    now.value,
  ),
);
</script>
<template>
  <CompetitionHeaderView
    :clock="clock"
    :events="events"
    :own-rank="ownRank"
    :notices="data?.notices ?? []"
    :unread-slugs="unreadSlugs"
    :push="push"
    :signing-out="signingOut"
    :sign-out-error="signOutError"
    :team-name="viewer?.state === 'CONTESTANT' ? viewer.team.name : undefined"
    :route-key="route.fullPath"
    @enable-push="enablePush"
    @disable-push="disablePush"
    @sign-out="logout"
  />
</template>
