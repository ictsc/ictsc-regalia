import { mount } from "@vue/test-utils";
import { expect, it, vi } from "vitest";
import ThemeToggle from "@ictsc/ui/components/ThemeToggle.vue";

it("names the theme setting and says what a press does", async () => {
  vi.stubGlobal("matchMedia", () => ({
    matches: false,
    addEventListener: () => {},
  }));
  const button = mount(ThemeToggle).find("button");
  await button.trigger("click");
  expect(button.text()).toBe("テーマ: ダーク");
  await button.trigger("click");
  expect(button.text()).toBe("テーマ: 自動");
  expect(button.attributes("title")).toBe(
    "現在はOS設定のライトテーマです。押すとダークテーマに切り替えます",
  );
  expect(button.attributes("aria-label")).toContain("テーマ: 自動");
});
