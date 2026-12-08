import type { Meta, StoryObj } from "@storybook/vue3-vite";
import BrandLogo from "./BrandLogo.vue";

const meta = {
  component: BrandLogo,
  title: "UI/Brand/BrandLogo",
} satisfies Meta<typeof BrandLogo>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const AsHomeLink: Story = {
  render: () => ({
    components: { BrandLogo },
    template: `<a class="brand" href="#" aria-label="ICTSC 2026 REGALIA ホーム"><BrandLogo /></a>`,
  }),
};
