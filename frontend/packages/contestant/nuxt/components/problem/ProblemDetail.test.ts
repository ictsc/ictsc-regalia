import { beforeAll, describe, expect, it } from "vitest";
import { flushPromises, mount, RouterLinkStub } from "@vue/test-utils";
import AnswerForm from "./AnswerForm.vue";
import AnswerHistory from "./AnswerHistory.vue";
import DeploymentHistory from "./DeploymentHistory.vue";
import ProblemHero from "./ProblemHero.vue";
import ProblemSwitcher from "./ProblemSwitcher.vue";
import ResetDialog from "./ResetDialog.vue";
import type { Problem } from "~/features/models";

const global = {
  stubs: { NuxtLink: RouterLinkStub, MarkdownContent: true },
};

beforeAll(() => {
  window.matchMedia ??= (query: string) =>
    ({ matches: false, media: query }) as MediaQueryList;
  // jsdom does not implement modal dialogs.
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
    this.open = true;
  };
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
    this.open = false;
    this.dispatchEvent(new Event("close"));
  };
});

const section = {
  name: "day2",
  startAt: "2026-09-02T00:00:00+09:00",
  endAt: "2026-09-03T00:00:00+09:00",
};
const problem = (code: string, score?: number): Problem => ({
  code,
  title: `問題 ${code}`,
  category: "ネットワーク",
  maxScore: 100,
  submissionableSchedules: [section],
  submissionStatus: { isSubmittable: true },
  score:
    score == null
      ? undefined
      : { markedScore: score, penalty: 0, score, maxScore: 100 },
});

describe("ProblemSwitcher", () => {
  const mountSwitcher = () =>
    mount(ProblemSwitcher, {
      props: { currentCode: "A02", problems: [problem("A01"), problem("A02")] },
      global,
      attachTo: document.body,
    });
  const open = (wrapper: ReturnType<typeof mountSwitcher>) => {
    const menu = wrapper.find("details").element;
    menu.open = true;
    return menu;
  };

  it("lists the problems by section and marks the current one", () => {
    const wrapper = mountSwitcher();
    const links = wrapper.findAllComponents(RouterLinkStub);
    expect(links.map((link) => link.props("to"))).toEqual([
      "/problems",
      "/problems/A01",
      "/problems/A02",
    ]);
    expect(links[2]!.attributes("aria-current")).toBe("page");
    expect(links[1]!.attributes("aria-current")).toBeUndefined();
    expect(wrapper.find("nav h2").text()).toBe("2日目");
    expect(wrapper.find("nav").attributes("aria-label")).toBe(
      "問題を切り替える",
    );
    wrapper.unmount();
  });

  it("closes on Escape, on a press outside and on choosing a problem", async () => {
    const wrapper = mountSwitcher();
    const summary = wrapper.find("summary").element;

    let menu = open(wrapper);
    await wrapper.find("details").trigger("keydown", { key: "Escape" });
    expect(menu.open).toBe(false);
    expect(document.activeElement).toBe(summary);

    menu = open(wrapper);
    document.body.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    expect(menu.open).toBe(false);

    menu = open(wrapper);
    await wrapper.findAll("nav a")[0]!.trigger("click");
    expect(menu.open).toBe(false);
    wrapper.unmount();

    // The page is remounted on the chosen problem.
    const next = mountSwitcher();
    expect(document.activeElement).toBe(next.find("summary").element);
    next.unmount();
  });
});

describe("ProblemHero", () => {
  const props = {
    code: "B02",
    title: "コンテナ",
    category: "サーバー",
    maxScore: 300,
    cooldownMinutes: 0,
    open: true,
  };
  it("puts category, score and status on the meta line", () => {
    const meta = mount(ProblemHero, { props }).find(".problem-meta");
    expect(meta.findAll(":scope > span").map((part) => part.text())).toEqual([
      "サーバー",
      "—/ 300点満点",
      "回答受付中",
    ]);
  });
  it("shows whether answers are accepted", () => {
    expect(mount(ProblemHero, { props }).find(".problem-cooldown").text()).toBe(
      "回答受付中",
    );
    const closed = mount(ProblemHero, { props: { ...props, open: false } });
    expect(closed.find(".problem-cooldown").text()).toBe("回答終了");
    expect(closed.find(".problem-cooldown").classes()).toContain(
      "is-answer-closed",
    );
  });
  it("prefers the cooldown over the open state", () => {
    const wrapper = mount(ProblemHero, {
      props: { ...props, cooldownMinutes: 18, open: false },
    });
    expect(wrapper.find(".problem-cooldown").text()).toBe("再提出まで18分");
    expect(wrapper.find(".problem-cooldown").classes()).not.toContain(
      "is-answer-closed",
    );
  });
});

describe("AnswerForm", () => {
  const props = {
    body: "原因",
    open: true,
    sending: false,
    submitted: false,
    cooldownSeconds: 0,
    savedAt: "",
    saveError: "",
    maxLength: 10,
    allowAttachments: false,
  };
  const submitButton = (wrapper: ReturnType<typeof mount>) =>
    wrapper.find<HTMLButtonElement>(".button-submit").element;

  it("submits only after confirming the preview", async () => {
    const wrapper = mount(AnswerForm, {
      props,
      global: { stubs: { MarkdownContent: true } },
    });
    expect(submitButton(wrapper).disabled).toBe(false);
    await wrapper.find("form").trigger("submit");
    expect(wrapper.emitted("submit")).toBeUndefined();
    const dialog = wrapper.find(".answer-confirm-dialog");
    expect(dialog.text()).toContain("この内容で提出しますか？");
    await dialog.find(".button-primary").trigger("click");
    expect(wrapper.emitted("submit")).toHaveLength(1);
  });

  it("counts characters without line breaks and blocks over-long answers", async () => {
    const wrapper = mount(AnswerForm, {
      props: { ...props, body: "1234567890\n\n" },
    });
    expect(wrapper.find(".answer-length").text()).toContain("10 / 10 文字");
    expect(submitButton(wrapper).disabled).toBe(false);
    await wrapper.setProps({ body: "12345678901" });
    expect(wrapper.find(".answer-length").text()).toContain("11 / 10 文字");
    expect(wrapper.find(".answer-length").classes()).toContain("is-over");
    expect(submitButton(wrapper).disabled).toBe(true);
  });

  it("hints that Escape leaves the field after Tab indents", async () => {
    const wrapper = mount(AnswerForm, { props, attachTo: document.body });
    expect(wrapper.find(".tab-hint").exists()).toBe(false);
    await wrapper.find("textarea").trigger("keydown", { key: "Tab" });
    expect(wrapper.find(".tab-hint").text()).toContain("Esc");
    wrapper.unmount();
  });

  it("switches between the editor and the Markdown preview", async () => {
    const wrapper = mount(AnswerForm, {
      props,
      global: { stubs: { MarkdownContent: true } },
      attachTo: document.body,
    });
    expect(wrapper.find(".answer-preview").exists()).toBe(false);
    const toggle = wrapper.find(".answer-preview-switch");
    expect(toggle.attributes("aria-checked")).toBe("false");
    await toggle.trigger("click");
    expect(toggle.attributes("aria-checked")).toBe("true");
    expect(wrapper.find(".answer-preview").exists()).toBe(true);
    expect(wrapper.find("textarea").isVisible()).toBe(false);
    wrapper.unmount();
  });

  it("creates a log attachment from pasted text", async () => {
    const wrapper = mount(AnswerForm, {
      props: { ...props, allowAttachments: true, attachments: [] },
    });
    expect(wrapper.find(".log-composer").exists()).toBe(false);
    await wrapper.find(".answer-attach-button").trigger("click");
    const composer = wrapper.find(".log-composer");
    expect(composer.find("input").element.value).toBe("log-1.txt");
    await composer.find("textarea").setValue("Oct 26 kernel: oops\n");
    await composer.findAll("button").at(-1)!.trigger("click");
    expect(wrapper.emitted("update:attachments")?.at(-1)).toEqual([
      [{ name: "log-1.txt", size: 20, content: "Oct 26 kernel: oops\n" }],
    ]);
    expect(wrapper.find(".log-composer").exists()).toBe(false);
  });

  it("rejects a pasted log that reuses an attached name", async () => {
    const wrapper = mount(AnswerForm, {
      props: {
        ...props,
        allowAttachments: true,
        attachments: [{ name: "app.log", size: 1, content: "x" }],
      },
    });
    await wrapper.find(".answer-attach-button").trigger("click");
    const composer = wrapper.find(".log-composer");
    await composer.find("input").setValue("app.log");
    await composer.find("textarea").setValue("y");
    await composer.findAll("button").at(-1)!.trigger("click");
    expect(composer.find("[role='alert']").text()).toContain("添付済み");
    expect(wrapper.emitted("update:attachments")).toBeUndefined();
  });

  it("attaches dropped log files and reports the rejected ones", async () => {
    const wrapper = mount(AnswerForm, {
      props: {
        ...props,
        allowAttachments: true,
        attachments: [{ name: "app.log", size: 1, content: "x" }],
      },
    });
    const zone = wrapper.find(".answer-attachments");
    const dataTransfer = {
      types: ["Files"],
      files: [
        new File(["second\n"], "app.log"),
        new File(["png"], "screen.png"),
      ],
      dropEffect: "none",
    };
    await zone.trigger("dragenter", { dataTransfer });
    expect(zone.classes()).toContain("is-drop-over");
    expect(wrapper.find(".answer-attach-button").text()).toContain("離すと");
    await zone.trigger("drop", { dataTransfer });
    await flushPromises();
    expect(zone.classes()).not.toContain("is-drop-ready");
    expect(wrapper.emitted("update:attachments")?.at(-1)).toEqual([
      [
        { name: "app.log", size: 1, content: "x" },
        { name: "app-2.log", size: 7, content: "second\n" },
      ],
    ]);
    expect(wrapper.find(".answer-drop-errors").text()).toContain("screen.png");
  });

  it("marks the attachment area while files are dragged over the page", async () => {
    const wrapper = mount(AnswerForm, {
      props: { ...props, allowAttachments: true, attachments: [] },
      attachTo: document.body,
    });
    const event = new Event("dragenter");
    Object.assign(event, { dataTransfer: { types: ["Files"] } });
    window.dispatchEvent(event);
    await wrapper.vm.$nextTick();
    const zone = wrapper.find(".answer-attachments");
    expect(zone.classes()).toContain("is-drop-ready");
    expect(zone.classes()).not.toContain("is-drop-over");
    expect(wrapper.find(".answer-attach-button").text()).toBe(
      "ここにドロップしてログを添付",
    );
    window.dispatchEvent(new Event("dragend"));
    await wrapper.vm.$nextTick();
    expect(zone.classes()).not.toContain("is-drop-ready");
    wrapper.unmount();
  });

  it("ignores files dropped outside the attachment area", async () => {
    const wrapper = mount(AnswerForm, {
      props: { ...props, allowAttachments: true, attachments: [] },
    });
    const dataTransfer = {
      types: ["Files"],
      files: [new File(["log\n"], "app.log")],
      dropEffect: "copy",
    };
    await wrapper.find("textarea").trigger("dragover", { dataTransfer });
    expect(dataTransfer.dropEffect).toBe("none");
    await wrapper.find("textarea").trigger("drop", { dataTransfer });
    await flushPromises();
    expect(wrapper.emitted("update:attachments")).toBeUndefined();
  });

  it("shows the content of an attached log", () => {
    const wrapper = mount(AnswerForm, {
      props: {
        ...props,
        allowAttachments: true,
        attachments: [{ name: "app.log", size: 6, content: "<b>x\n" }],
      },
    });
    const entry = wrapper.find(".answer-attachment-list details");
    expect(entry.find("summary").text()).toContain("app.log");
    expect(entry.find("pre").text()).toBe("<b>x");
    expect(entry.find("pre b").exists()).toBe(false);
  });

  it("offers log attachments only when the problem allows them", () => {
    const notice = "この問題ではログを添付できません";
    const refused = mount(AnswerForm, { props });
    expect(refused.find(".answer-attachments").exists()).toBe(false);
    expect(refused.text()).toContain(notice);
    const allowed = mount(AnswerForm, {
      props: { ...props, allowAttachments: true },
    });
    expect(allowed.find(".answer-attachments").exists()).toBe(true);
    expect(allowed.text()).not.toContain(notice);
  });

  it("disables submission while closed, cooling down, sending or empty", () => {
    for (const change of [
      { open: false },
      { cooldownSeconds: 30 },
      { sending: true },
      { body: "  " },
    ]) {
      expect(
        submitButton(mount(AnswerForm, { props: { ...props, ...change } }))
          .disabled,
      ).toBe(true);
    }
  });

  it("updates the body and shows status messages", async () => {
    const wrapper = mount(AnswerForm, {
      props: {
        ...props,
        submitted: true,
        cooldownSeconds: 754,
        actionError: new Error("失敗しました"),
      },
    });
    await wrapper.find("textarea").setValue("新しい回答");
    expect(wrapper.emitted("update:body")?.at(-1)).toEqual(["新しい回答"]);
    expect(wrapper.text()).toContain("回答を提出しました");
    expect(wrapper.text()).toContain("再提出まで 12分34秒");
    expect(wrapper.find('[role="alert"]').text()).toBe("失敗しました");
  });

  it("offers the drafts of other tabs next to the shown one", async () => {
    const wrapper = mount(AnswerForm, {
      props: {
        ...props,
        otherDrafts: [
          { body: "別の回答", savedAt: "2026-09-02T03:00:00Z", tab: "b" },
        ],
      },
    });
    const conflict = wrapper.find(".draft-conflict");
    expect(conflict.find("pre").text()).toBe("別の回答");
    expect(conflict.text()).toContain("このタブの下書きも保存済みです");
    for (const button of conflict.findAll("button"))
      await button.trigger("click");
    expect(wrapper.emitted("chooseDraft")).toEqual([["原因"], ["別の回答"]]);
    await wrapper.setProps({ saveError: "保存できません" });
    expect(conflict.text()).not.toContain("保存済み");
    expect(mount(AnswerForm, { props }).find(".draft-conflict").exists()).toBe(
      false,
    );
  });

  it("shows draft save state", () => {
    const saved = mount(AnswerForm, {
      props: { ...props, savedAt: "2026-09-02T03:00:00.000Z" },
    });
    expect(saved.find(".draft-save-status time").exists()).toBe(true);
    const failed = mount(AnswerForm, {
      props: { ...props, saveError: "保存できません" },
    });
    expect(failed.find(".answer-heading-row [role='alert']").text()).toBe(
      "保存できません",
    );
  });
});

describe("DeploymentHistory", () => {
  it("lists deployments and connection state", () => {
    const empty = mount(DeploymentHistory, {
      props: {
        deployments: [],
        penaltyThreshold: 2,
        deploying: true,
        streamError: true,
        resetDisabled: false,
      },
    });
    expect(empty.text()).toContain("減点なしの上限: 2回");
    expect(empty.text()).toContain("再展開を要求しています");
    expect(empty.text()).toContain("更新の接続を確認しています");
    expect(empty.text()).toContain("再展開履歴はありません。");

    const listed = mount(DeploymentHistory, {
      props: {
        deployments: [
          {
            revision: 2,
            status: "DEPLOYING",
            requestedAt: "2026-09-02T03:00:00Z",
            penalty: 0,
          },
        ],
        penaltyThreshold: 2,
        deploying: false,
        streamError: false,
        resetDisabled: false,
      },
    });
    expect(listed.find("li").text()).toMatch(
      /^#2 展開中 \/ 要求日時 9\/\d \d\d:00 \/ 減点 0$/,
    );
  });

  it("leaves out the limit and penalties without a threshold", () => {
    const wrapper = mount(DeploymentHistory, {
      props: {
        deployments: [
          {
            revision: 1,
            status: "COMPLETED",
            requestedAt: "2026-09-02T03:00:00Z",
            penalty: 0,
          },
        ],
        penaltyThreshold: null,
        deploying: false,
        streamError: false,
        resetDisabled: false,
      },
    });
    expect(wrapper.find("li").text()).toContain("完了");
    expect(wrapper.text()).not.toContain("減点");
  });
});

describe("AnswerHistory", () => {
  const answers = [
    { id: 2, submittedAt: "2026-09-02T03:00:00Z", contentCommit: "a" },
    {
      id: 1,
      submittedAt: "2026-09-02T02:00:00Z",
      contentCommit: "a",
      score: { markedScore: 50, penalty: 0, score: 50, maxScore: 100 },
    },
  ];
  it("links each answer and marks the selected one", () => {
    const wrapper = mount(AnswerHistory, {
      props: {
        problemCode: "B02",
        answers,
        selectedAnswerNumber: 1,
        selectedAnswer: { answerBody: "回答本文", attachments: [] },
      },
      global,
    });
    const links = wrapper.findAllComponents(RouterLinkStub);
    expect(links[1]!.props("to")).toEqual({
      path: "/problems/B02",
      query: { answer: "1" },
      hash: "#selected-answer",
    });
    expect(links[1]!.attributes("aria-current")).toBe("true");
    expect(links[0]!.attributes("aria-current")).toBeUndefined();
    expect(wrapper.findAll("tbody tr")[0]!.text()).toContain("採点中");
    expect(wrapper.find(".selected-answer h3").text()).toBe(
      `提出 #1・${new Date(answers[1]!.submittedAt).toLocaleString("ja-JP")}・50点`,
    );
  });
  it("shows the empty state", () => {
    const wrapper = mount(AnswerHistory, {
      props: { problemCode: "B02", answers: [], selectedAnswerNumber: null },
      global,
    });
    expect(wrapper.text()).toContain("提出はありません。");
    expect(wrapper.find(".selected-answer").exists()).toBe(false);
  });
});

describe("DeploymentHistory reset", () => {
  const props = {
    deployments: [],
    penaltyThreshold: 2,
    deploying: false,
    streamError: false,
  };
  it("requests a reset", async () => {
    const wrapper = mount(DeploymentHistory, {
      props: { ...props, resetDisabled: false },
    });
    await wrapper.find(".detail-reset").trigger("click");
    expect(wrapper.emitted("reset")).toHaveLength(1);
    const disabled = mount(DeploymentHistory, {
      props: { ...props, resetDisabled: true },
    });
    expect(
      disabled.find<HTMLButtonElement>(".detail-reset").element.disabled,
    ).toBe(true);
  });
});

describe("ResetDialog", () => {
  it("opens from the model and reports cancel and confirm", async () => {
    const wrapper = mount(ResetDialog, {
      props: { open: false, penaltyThreshold: 2 },
      attachTo: document.body,
    });
    const dialog = wrapper.find<HTMLDialogElement>("dialog").element;
    expect(dialog.open).toBe(false);
    await wrapper.setProps({ open: true });
    expect(dialog.open).toBe(true);
    expect(wrapper.text()).toContain("減点なしの上限: 2回");
    await wrapper.setProps({ penaltyThreshold: null });
    expect(wrapper.text()).toContain("減点される場合があります");
    expect(wrapper.text()).not.toContain("減点なしの上限");

    await wrapper.find(".button-primary").trigger("click");
    expect(wrapper.emitted("confirm")).toHaveLength(1);
    await wrapper.find(".button-secondary").trigger("click");
    expect(wrapper.emitted("update:open")?.at(-1)).toEqual([false]);
    wrapper.unmount();
  });
});
