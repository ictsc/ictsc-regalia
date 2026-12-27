import { describe, expect, it } from "vitest";
import { redeployNotice } from "./redeploy";

describe("redeployNotice", () => {
  it("estimates the penalty from the count after one more redeploy", () => {
    const rule = { redeployable: true, penaltyThreshold: 2 };
    expect(redeployNotice(rule, 1)).toContain("減点は付かない見込み");
    expect(redeployNotice(rule, 2)).toContain("減点が付く見込み");
    expect(redeployNotice({ ...rule, penaltyThreshold: 0 }, 0)).toContain(
      "減点が付く見込み",
    );
  });
  it("leaves a problem without a threshold to the staff", () => {
    expect(
      redeployNotice({ redeployable: true, penaltyThreshold: null }, 3),
    ).toBe("減点の扱いは運営が判断します。問題文とルールを確認してください。");
  });
  it("says when a problem cannot be redeployed", () => {
    expect(
      redeployNotice({ redeployable: false, penaltyThreshold: null }, 0),
    ).toBe("この問題は再展開できません。");
  });
});
