import type { Meta, StoryObj } from "@storybook/vue3-vite";
import CompetitionHeaderView from "./CompetitionHeaderView.vue";
import { contestClock, upcomingEvents } from "~/features/schedule/clock";
import { withContestantFrame } from "~/stories/decorators";
import {
  fixedNow,
  idlePush,
  notices,
  problems,
  sections,
} from "~/stories/fixtures";

const entries = Object.values(sections);

const meta = {
  component: CompetitionHeaderView,
  title: "Contestant/Header/CompetitionHeaderView",
  decorators: [withContestantFrame()],
  parameters: { layout: "fullscreen", route: "/problems" },
  args: {
    events: upcomingEvents(entries, problems, fixedNow),
    ownRank: 12,
    clock: contestClock(entries, fixedNow),
    notices,
    unreadSlugs: [],
    push: idlePush,
    teamName: "KERNEL PANIC",
    routeKey: "/problems",
  },
} satisfies Meta<typeof CompetitionHeaderView>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Running: Story = {};

/** Too late to correct an answer sent now. */
export const LastCall: Story = {
  args: {
    clock: contestClock(entries, Date.parse("2026-09-02T14:05:00+09:00")),
  },
};

export const UnreadNotices: Story = {
  args: { unreadSlugs: [notices[0]!.slug] },
};

export const BeforeStart: Story = {
  args: {
    clock: contestClock(entries, Date.parse("2026-08-31T21:00:00+09:00")),
  },
};

export const ContestFinished: Story = {
  args: {
    clock: contestClock(entries, Date.parse("2026-09-03T09:00:00+09:00")),
  },
};

/** 二次予選モードで最終公開前。順位を出さない。 */
export const RankingHidden: Story = { args: { ownRank: undefined } };

export const Mobile: Story = {
  globals: { viewport: { value: "mobile1", isRotated: false } },
};
