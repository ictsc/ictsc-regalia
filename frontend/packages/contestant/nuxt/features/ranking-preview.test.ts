import { describe, expect, it } from "vitest";
import type { Rank } from "./models";
import { headerRankingItems } from "./ranking";
import { previewRanking } from "./ranking-preview";

const ranking: Rank[] = [
  { rank: 1, teamCode: 2, teamName: "A", organization: "", score: 2000 },
  { rank: 2, teamCode: 12, teamName: "Own", organization: "", score: 1500 },
  { rank: 3, teamCode: 13, teamName: "C", organization: "", score: 1000 },
];
const ranks = (state: Parameters<typeof previewRanking>[2]) => {
  const preview = previewRanking(ranking, 12, state);
  return headerRankingItems(preview.ranking, preview.ownTeamCode).map((item) =>
    item.kind === "rank"
      ? `${item.entry.rank}${item.entry.teamCode === 12 ? "*" : ""}`
      : `tie${item.count}`,
  );
};

describe("previewRanking", () => {
  it("keeps the real ranking", () => {
    expect(ranks("actual")).toEqual(["1", "2*", "3"]);
  });

  it("puts the own team first, in the middle or last", () => {
    expect(ranks("first")).toEqual(["1*", "2"]);
    expect(ranks("middle")).toEqual(["1", "2", "3*", "4"]);
    expect(ranks("last")).toEqual(["1", "4", "5*"]);
  });

  it("ties the own team with the next one", () => {
    expect(ranks("tie")).toEqual(["1", "2", "3*", "tie2"]);
  });

  it("leaves the own team out, or the ranking hidden", () => {
    expect(ranks("unranked")).toEqual(["1"]);
    expect(previewRanking(ranking, 12, "hidden").hidden).toBe(true);
  });

  it("keeps each position's score", () => {
    const preview = previewRanking(ranking, 12, "first");
    expect(preview.ranking[0]).toMatchObject({ teamCode: 12, score: 2000 });
  });
});
