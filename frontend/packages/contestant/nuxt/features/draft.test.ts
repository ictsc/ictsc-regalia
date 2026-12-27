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
  it("lists the other tabs' texts of one problem until one is chosen", () => {
    localStorage.clear();
    const key = draftKey("alice", 12, "A01");
    const draft = (body: string, tab: string, minute: number) => ({
      body,
      tab,
      savedAt: `2026-09-02T03:0${minute}:00.000Z`,
    });
    setAsideDraft(localStorage, key, draft("古い文", "a", 0));
    setAsideDraft(localStorage, key, draft("二つ目", "b", 1));
    setAsideDraft(localStorage, key, draft("同じ文", "c", 2));
    setAsideDraft(localStorage, `${key}2`, draft("別の問題", "d", 3));
    saveDraft(localStorage, key, "いまの文", "e");
    const bodies = (body: string, tab: string) =>
      otherDrafts(localStorage, key, { body, tab }).map((other) => other.body);
    expect(bodies("同じ文", "a")).toEqual(["いまの文", "二つ目"]);
    clearAsideDrafts(localStorage, key);
    expect(bodies("同じ文", "a")).toEqual([]);
    expect(loadDraft(localStorage, key)?.body).toBe("いまの文");
    expect(
      otherDrafts(localStorage, `${key}2`, { body: "", tab: "a" }),
    ).toHaveLength(1);
  });
  it("rejects malformed drafts and does not import unowned legacy data", () => {
    localStorage.clear();
    localStorage.setItem("/problems/A01/answer", "legacy");
    expect(loadDraft(localStorage, draftKey("alice", 12, "A01"))).toBeNull();
    localStorage.setItem("bad", '{"body":3}');
    expect(() => loadDraft(localStorage, "bad")).toThrow();
  });
});
