import type { Meta, StoryObj } from "@storybook/vue3-vite";
import RankingView from "./RankingView.vue";
import { withContestantFrame } from "~/stories/decorators";
import { ownTeamCode, ranking, sections } from "~/stories/fixtures";

const meta = {
  component: RankingView,
  title: "Contestant/Ranking/RankingView",
  decorators: [
    withContestantFrame(),
    () => ({ template: "<main><story /></main>" }),
  ],
  parameters: { layout: "fullscreen", route: "/ranking" },
  args: {
    snapshot: {
      ranking,
      frozen: false,
      fetchedAt: "2026-09-02T12:00:00+09:00",
      hidden: false,
    },
    schedule: Object.values(sections),
    ownTeamCode,
  },
} satisfies Meta<typeof RankingView>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Typical: Story = {};

export const Frozen: Story = {
  args: {
    snapshot: {
      ranking,
      frozen: true,
      frozenAt: "2026-09-02T13:13:48+09:00",
      hidden: false,
    },
  },
};

export const Tie: Story = {
  args: {
    snapshot: {
      ranking: ranking.map((entry) =>
        entry.teamCode === 13 ? { ...entry, rank: 12, score: 1230 } : entry,
      ),
      frozen: false,
      hidden: false,
    },
  },
};

export const LongNames: Story = {
  args: {
    snapshot: {
      ranking: ranking.map((entry, index) =>
        index === 2
          ? {
              ...entry,
              teamName: "KERNEL PANIC AND THE INFINITE RETRANSMISSION",
              organization: "国立ネットワーク工学技術大学院大学 情報通信研究会",
            }
          : entry,
      ),
      frozen: false,
      hidden: false,
    },
  },
};

/** Nobody but the first has points yet: the others have no wave. */
export const FirstPoints: Story = {
  args: {
    snapshot: {
      ranking: ranking.map((entry, index) =>
        index === 0
          ? {
              ...entry,
              score: 100,
              scoreGains: [{ at: "2026-09-01T00:20:00+09:00", points: 100 }],
            }
          : { ...entry, rank: 2, score: 0, scoreGains: [] },
      ),
      frozen: false,
      fetchedAt: "2026-09-01T00:45:00+09:00",
      hidden: false,
    },
  },
};

export const Empty: Story = {
  args: { snapshot: { ranking: [], frozen: false, hidden: false } },
};

export const Loading: Story = {
  args: { snapshot: undefined, pending: true },
};

export const Mobile: Story = {
  globals: { viewport: { value: "mobile1", isRotated: false } },
};

/** 二次予選モードで最終公開前。順位は返らない。 */
export const Hidden: Story = {
  args: { snapshot: { ranking: [], frozen: false, hidden: true } },
};
