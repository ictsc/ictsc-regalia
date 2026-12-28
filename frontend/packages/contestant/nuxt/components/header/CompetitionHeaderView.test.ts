import { describe, expect, it } from "vitest";
import { mount, RouterLinkStub } from "@vue/test-utils";
import CompetitionHeaderView from "./CompetitionHeaderView.vue";
import HeaderClock from "./HeaderClock.vue";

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
      clock: {
        name: "後半",
        before: "休憩",
        text: "2:13",
        seconds: "48",
        until: "17:00",
        running: true,
        lastCall: false,
        finalMinute: false,
      },
      events: [],
      ownRank: 7,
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
    global: {
      stubs: { NuxtLink: RouterLinkStub },
      components: { NuxtLink: RouterLinkStub },
    },
  });
}

describe("CompetitionHeaderView", () => {
  it("marks the place in the menu a page belongs to", () => {
    const current = (routeKey: string) =>
      mountHeader({ routeKey })
        .findAll(".header-menu .is-current")
        .map((link) => link.find("span").text());
    expect(current("/problems/A04")).toEqual(["問題"]);
    expect(current("/activity")).toEqual(["問題"]);
    expect(current("/guide/rule")).toEqual(["大会案内"]);
    expect(current("/announces")).toEqual([]);
  });

  it("shows the own rank only while there is one to show", () => {
    expect(mountHeader().find(".header-rank").text()).toBe("自チームは7位");
    expect(
      mountHeader({ ownRank: undefined }).find(".header-rank").exists(),
    ).toBe(false);
  });

  it("opens the clock on what comes next", () => {
    const event = { at: 0, time: "14:09", wait: "9分後" };
    const wrapper = mountHeader({
      events: [
        {
          ...event,
          key: "a",
          what: "遅い SQL",
          verb: "再提出できる",
          to: "/problems/A04",
        },
        { ...event, key: "b", what: "後半", verb: "終了" },
      ],
    });
    const clock = wrapper.find(".competition-clock");
    expect(clock.find("summary").attributes("aria-label")).toBe(
      "後半、残り 2:13:48、〜17:00",
    );
    expect(clock.find("summary time").text()).toBe("2:13");
    const rows = clock.findAll(".clock-event");
    expect(rows.map((row) => row.element.tagName)).toEqual(["A", "P"]);
    expect(rows[0]!.text()).toContain("遅い SQL");
    const links = wrapper
      .findComponent(HeaderClock)
      .findAllComponents(RouterLinkStub);
    expect(links.map((link) => link.props("to"))).toEqual([
      "/problems/A04",
      "/guide",
    ]);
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
});
