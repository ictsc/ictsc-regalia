import { describe, expect, it } from "vitest";
import {
  clearAsideDrafts,
  draftKey,
  loadDraft,
  otherDrafts,
  saveDraft,
  setAsideDraft,
} from "./draft";
describe("private browser drafts", () => {
  it("round trips Unicode and keeps identities, teams, and problems separate", () => {
    localStorage.clear();
    const key = draftKey("alice", 12, "A01");
    saveDraft(localStorage, key, "原因と復旧確認\n日本語", "a");
    expect(loadDraft(localStorage, key)?.body).toBe("原因と復旧確認\n日本語");
    for (const other of [
      draftKey("bob", 12, "A01"),
      draftKey("alice", 13, "A01"),
      draftKey("alice", 12, "A02"),
    ])
      expect(loadDraft(localStorage, other)).toBeNull();
  });
  it("reports storage errors without claiming a save succeeded", () => {
    expect(() =>
      saveDraft(
        {
          setItem() {
            throw new DOMException("quota");
          },
        },
        "draft",
        "body",
        "a",
      ),
    ).toThrow("quota");
    expect(() =>
      loadDraft(
        {
          getItem() {
            throw new Error("disabled");
          },
        },
        "draft",
      ),
    ).toThrow("disabled");
  });
  it("keeps the other tabs' texts of one problem until they are cleared", () => {
    localStorage.clear();
    const key = draftKey("alice", 12, "A01");
    const draft = (body: string, tab: string, minute: number) => ({
      body,
      tab,
      savedAt: `2026-09-02T03:0${minute}:00.000Z`,
    });
    setAsideDraft(localStorage, key, draft("古い文", "a", 0));
    setAsideDraft(localStorage, key, draft("二つ目", "b", 2));
    setAsideDraft(localStorage, key, draft("二つ目の前の版", "b", 1));
    setAsideDraft(localStorage, key, draft("同じ文", "c", 3));
    setAsideDraft(localStorage, `${key}2`, draft("別の問題", "d", 4));
    saveDraft(localStorage, key, "いまの文", "e");
    const others = () =>
      otherDrafts(localStorage, key, "同じ文").map((other) => other.body);
    expect(others()).toEqual(["いまの文", "二つ目", "古い文"]);
    clearAsideDrafts(localStorage, key, ["同じ文"], "a");
    expect(others()).toEqual(["いまの文", "二つ目"]);
    clearAsideDrafts(localStorage, key, ["二つ目"], "e");
    expect(others()).toEqual([]);
    expect(loadDraft(localStorage, key)?.body).toBe("いまの文");
    expect(otherDrafts(localStorage, `${key}2`, "")).toHaveLength(1);
  });
  it("reads drafts saved before tabs were told apart", () => {
    localStorage.clear();
    const key = draftKey("alice", 12, "A01");
    localStorage.setItem(
      key,
      JSON.stringify({ body: "以前の文", savedAt: "2026-09-02T03:00:00.000Z" }),
    );
    expect(loadDraft(localStorage, key)).toMatchObject({
      body: "以前の文",
      tab: "",
      chosen: false,
    });
  });
  it("rejects malformed drafts and does not import unowned legacy data", () => {
    localStorage.clear();
    localStorage.setItem("/problems/A01/answer", "legacy");
    expect(loadDraft(localStorage, draftKey("alice", 12, "A01"))).toBeNull();
    localStorage.setItem("bad", '{"body":3}');
    expect(() => loadDraft(localStorage, "bad")).toThrow();
  });
});
