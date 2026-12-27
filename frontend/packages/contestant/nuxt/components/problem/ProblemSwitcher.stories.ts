import type { Meta, StoryObj } from "@storybook/vue3-vite";
import ProblemSwitcher from "./ProblemSwitcher.vue";
import { withContestantFrame } from "~/stories/decorators";
import { problems } from "~/stories/fixtures";

const meta = {
  component: ProblemSwitcher,
  title: "Contestant/Problems/ProblemSwitcher",
  decorators: [
    withContestantFrame(),
    () => ({
      template: `<main><div class="detail-layout"><story /></div></main>`,
    }),
  ],
  parameters: {
    layout: "fullscreen",
    bodyClass: "detail-page",
    route: "/problems/B02",
  },
  args: { problems, currentCode: "B02" },
} satisfies Meta<typeof ProblemSwitcher>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Typical: Story = {};

export const Open: Story = {
  play: ({ canvasElement }) => {
    canvasElement.querySelector("details")!.open = true;
  },
};

export const Mobile: Story = {
  ...Open,
  globals: { viewport: { value: "mobile1", isRotated: false } },
};
