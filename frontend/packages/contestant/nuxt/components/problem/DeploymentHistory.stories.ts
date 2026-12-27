import type { Meta, StoryObj } from "@storybook/vue3-vite";
import DeploymentHistory from "./DeploymentHistory.vue";
import { withContestantFrame, withDetailContent } from "~/stories/decorators";
import { makeDeployment } from "~/stories/fixtures";

const meta = {
  component: DeploymentHistory,
  title: "Contestant/ProblemDetail/DeploymentHistory",
  decorators: [withContestantFrame(), withDetailContent],
  parameters: { layout: "fullscreen", bodyClass: "detail-page" },
  args: {
    deployments: [],
    rule: { redeployable: true, penaltyThreshold: 2 },
    deploying: false,
    streamError: false,
    listStale: false,
    resetDisabled: false,
  },
} satisfies Meta<typeof DeploymentHistory>;
export default meta;
type Story = StoryObj<typeof meta>;

export const None: Story = {};

export const Requesting: Story = {
  args: { deploying: true },
};

export const InProgress: Story = {
  args: {
    deployments: [
      makeDeployment(2, "DEPLOYING"),
      makeDeployment(1, "COMPLETED"),
    ],
  },
};

export const Failed: Story = {
  args: { deployments: [makeDeployment(1, "FAILED")] },
};

export const OverThreshold: Story = {
  args: {
    deployments: [5, 4, 3, 2, 1].map((revision) =>
      makeDeployment(revision, "COMPLETED"),
    ),
  },
};

export const Manual: Story = {
  args: {
    deployments: [makeDeployment(1, "COMPLETED")],
    rule: { redeployable: true, penaltyThreshold: null },
  },
};

export const Unredeployable: Story = {
  args: {
    rule: { redeployable: false, penaltyThreshold: null },
    resetDisabled: true,
  },
};

export const Reconnecting: Story = {
  args: {
    deployments: [makeDeployment(1, "QUEUED")],
    streamError: true,
    listStale: true,
  },
};
