import { describe, expect, it } from "vitest";
import { mount, RouterLinkStub } from "@vue/test-utils";
import CompetitionHeaderView from "./CompetitionHeaderView.vue";
import { headerRankingItems } from "~/features/ranking";
import type { Rank } from "~/features/models";

const ranking: Rank[] = [
  { rank: 1, teamCode: 2, teamName: "A", organization: "", score: 2000 },
  { rank: 2, teamCode: 12, teamName: "B", organization: "", score: 1500 },
  { rank: 3, teamCode: 13, teamName: "C", organization: "", score: 1000 },
];

const notice = (slug: string, day: string) => ({
  slug,
  title: slug,
  markdown: "",
  body: "",
  effectiveFrom: `2026-09-0${day}T12:00:00+09:00`,
});

function mountHeader(
  props: Partial<InstanceType<typeof CompetitionHeaderView>["$props"]> = {},
) {
  return mount(CompetitionHeaderView, {
    props: {
      compact: false,
      rankingItems: headerRankingItems(ranking, 12),
      ownTeamCode: 12,
      maxScore: 3000,
      clock: {
        name: "本日の残り時間",
        text: "2:13",
        seconds: "48",
        until: "17:00",
        lastCall: false,
        finalMinute: false,
      },
      demoMode: false,
      notices: [notice("old", "1"), notice("new", "2")],
      unreadSlugs: [],
      push: {
        status: "unsubscribed",
        supported: true,
        denied: false,
        serverEnabled: true,
        busy: false,
        error: undefined,
      },
      teamName: "KERNEL PANIC",
      routeKey: "/problems",
      ...props,
    },
    global: { stubs: { NuxtLink: RouterLinkStub } },
  });
}

describe("CompetitionHeaderView", () => {
  it("shows neighboring ranks and the own team's score", () => {
    const wrapper = mountHeader();
    const ranks = wrapper.findAll(".header-neighbors > span");
    expect(ranks.map((r) => r.find("small").text())).toEqual([
      "1位",
      "2位",
      "3位",
    ]);
    const own = wrapper.find(".is-team");
    expect(own.text()).toContain("1,500");
    expect(own.text()).toContain("/ 3,000");
    const clock = wrapper.find(".competition-clock");
    expect(clock.find(".clock-name").text()).toBe("本日の残り時間");
    expect(clock.find("time").text()).toBe("2:13");
    expect(clock.find(".clock-side").text()).toBe("48〜\u206017:00");
  });

  it("leaves out the ranking but keeps the menu when the ranking is hidden", () => {
    const wrapper = mountHeader({ rankingHidden: true });
    expect(wrapper.find(".header-ranking").exists()).toBe(false);
    expect(wrapper.find(".header-account").exists()).toBe(true);
  });

  it("uses the simplified navigation in compact mode", () => {
    const wrapper = mountHeader({ compact: true });
    expect(wrapper.classes()).toContain("simple-header-version");
    expect(wrapper.find(".header-performance").exists()).toBe(false);
    expect(wrapper.find(".simple-header-nav").exists()).toBe(true);
  });

  it("marks unread notices on the bell and in its panel, newest first", () => {
    const wrapper = mountHeader({ unreadSlugs: ["new"] });
    expect(wrapper.find(".header-notices summary").attributes()).toMatchObject({
      "aria-label": "お知らせ、未読1件",
      title: "お知らせ、未読1件",
    });
    expect(
      wrapper.find(".header-notices summary .notification-dot").exists(),
    ).toBe(true);
    const rows = wrapper.findAll(".header-notices .notice-row");
    expect(rows.map((row) => row.classes("is-unread"))).toEqual([true, false]);
    expect(rows[0]!.text()).toContain("未読");
    expect(
      mountHeader().find(".header-notices summary .notification-dot").exists(),
    ).toBe(false);
  });

  it("says why notifications cannot be turned on", () => {
    const push = mountHeader().props().push;
    const note = (change: object) => {
      const button = mountHeader({ push: { ...push, ...change } }).find(
        ".push-switch",
      );
      return [button.find("small").text(), button.attributes("disabled")];
    };
    expect(note({})).toEqual(["新しいお知らせを受け取れます", undefined]);
    expect(note({ denied: true })).toEqual([
      "ブラウザの設定で止められています",
      "",
    ]);
    expect(note({ supported: false })).toEqual([
      "このブラウザでは使えません",
      "",
    ]);
    expect(note({ status: "subscribed" })).toEqual([
      "このブラウザで受け取ります",
      undefined,
    ]);
  });

  it("turns notifications on and off and signs out", async () => {
    const wrapper = mountHeader();
    await wrapper.find(".push-switch").trigger("click");
    await wrapper.setProps({
      push: { ...wrapper.props().push, status: "subscribed" },
    });
    await wrapper.find(".push-switch").trigger("click");
    await wrapper.findAll(".header-settings button").at(-1)!.trigger("click");
    expect(Object.keys(wrapper.emitted())).toEqual(
      expect.arrayContaining(["enablePush", "disablePush", "signOut"]),
    );
  });

  it("closes a panel on Escape, on a press outside and on a new route", async () => {
    const wrapper = mountHeader();
    const panel = wrapper.find<HTMLDetailsElement>(".header-settings").element;
    for (const close of [
      () =>
        document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })),
      () =>
        document.body.dispatchEvent(
          new Event("pointerdown", { bubbles: true }),
        ),
      () => wrapper.setProps({ routeKey: "/ranking" }),
    ]) {
      panel.open = true;
      await close();
      expect(panel.open).toBe(false);
    }
  });

  it("shows the team in the mobile menu", () => {
    const wrapper = mountHeader();
    expect(wrapper.find(".mobile-team-badge").text()).toBe("KERNEL PANIC");
    expect(
      mountHeader({ teamName: undefined }).find(".mobile-team-badge").exists(),
    ).toBe(false);
  });

  it("closes the mobile menu when the route changes", async () => {
    const wrapper = mountHeader();
    const menu = wrapper.find<HTMLDetailsElement>(".mobile-menu").element;
    menu.open = true;
    await wrapper.setProps({ routeKey: "/ranking" });
    expect(menu.open).toBe(false);
  });

  it("links the clock to the schedule", () => {
    const clock = mountHeader()
      .findAllComponents(RouterLinkStub)
      .find((link) => link.classes("competition-clock"));
    expect(clock?.props("to")).toBe("/schedule");
    expect(clock?.attributes("aria-label")).toBe(
      "本日の残り時間 2:13:48、〜17:00（スケジュールを見る）",
    );
  });
});

describe("CompetitionHeaderView ranking menu", () => {
  it("keeps the browser's menu outside demo mode", async () => {
    const wrapper = mountHeader();
    const event = new MouseEvent("contextmenu", {
      bubbles: true,
      cancelable: true,
    });
    wrapper.find(".header-ranking").element.dispatchEvent(event);
    await wrapper.vm.$nextTick();
    expect(event.defaultPrevented).toBe(false);
    expect(wrapper.find(".header-ranking-menu").exists()).toBe(false);
  });

  it("picks a ranking state from the context menu in demo mode", async () => {
    const wrapper = mountHeader({
      rankingMenu: true,
      rankingPreview: "actual",
    });
    await wrapper
      .find(".header-ranking")
      .trigger("contextmenu", { clientX: 300, clientY: 40 });
    const items = wrapper.findAll(".header-ranking-menu [role=menuitemradio]");
    expect(items.map((item) => item.text())).toEqual([
      "実際の順位",
      "1位",
      "途中の順位",
      "最下位",
      "同率あり",
      "自チームが順位表にない",
      "順位を出さない（二次予選）",
    ]);
    expect(items[0]!.attributes("aria-checked")).toBe("true");
    await items[4]!.trigger("click");
    expect(wrapper.emitted("update:rankingPreview")).toEqual([["tie"]]);
    expect(wrapper.find(".header-ranking-menu").exists()).toBe(false);
  });

  it("leaves links their own menu and closes on Escape", async () => {
    const wrapper = mountHeader({ rankingMenu: true });
    const link = wrapper.find(".header-account a").element;
    const event = new MouseEvent("contextmenu", {
      bubbles: true,
      cancelable: true,
    });
    link.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
    await wrapper.find(".header-ranking").trigger("contextmenu");
    expect(wrapper.find(".header-ranking-menu").exists()).toBe(true);
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    await wrapper.vm.$nextTick();
    expect(wrapper.find(".header-ranking-menu").exists()).toBe(false);
  });
});
