import type { Rank } from "./models";

// The top bar's ranking can be shown in each of its states from a context
// menu in demo mode (CompetitionHeader.vue), to present or check them
// without arranging scores. Each state is made from the real ranking: the
// own team takes the position the state needs, and the scores stay where
// they were.

export const rankingPreviewStates = {
  actual: "実際の順位",
  first: "1位",
  middle: "途中の順位",
  last: "最下位",
  tie: "同率あり",
  unranked: "自チームが順位表にない",
  hidden: "順位を出さない（二次予選）",
} as const;
export type RankingPreviewState = keyof typeof rankingPreviewStates;

export type RankingPreview = {
  ranking: Rank[];
  ownTeamCode?: number;
  hidden: boolean;
};

/** A ranking of at least five teams, padded with placeholders. */
function sampleRanking(ranking: Rank[], ownTeamCode: number): Rank[] {
  const teams = [...ranking].sort((a, b) => a.rank - b.rank);
  if (!teams.some((team) => team.teamCode === ownTeamCode))
    teams.push({
      rank: teams.length + 1,
      teamCode: ownTeamCode,
      teamName: "自チーム",
      organization: "",
      score: 0,
    });
  for (let index = teams.length; index < 5; index += 1)
    teams.push({
      rank: index + 1,
      teamCode: -(index + 1),
      teamName: `チーム${index + 1}`,
      organization: "",
      score: 0,
    });
  const top = Math.max(1000, teams[0]!.score);
  return teams.map((team, index) => ({
    ...team,
    rank: index + 1,
    score: team.score > 0 ? team.score : Math.round(top * (1 - index / 8)),
  }));
}

/** Moves the own team to position index, keeping each position's score. */
function placeOwn(teams: Rank[], ownTeamCode: number, index: number): Rank[] {
  const from = teams.findIndex((team) => team.teamCode === ownTeamCode);
  const identities = teams.map(({ teamCode, teamName, organization }) => ({
    teamCode,
    teamName,
    organization,
  }));
  const [own] = identities.splice(from, 1);
  identities.splice(index, 0, own!);
  return teams.map((team, position) => ({ ...team, ...identities[position]! }));
}

export function previewRanking(
  ranking: Rank[],
  ownTeamCode: number | undefined,
  state: RankingPreviewState,
): RankingPreview {
  if (state === "actual") return { ranking, ownTeamCode, hidden: false };
  if (state === "hidden") return { ranking: [], ownTeamCode, hidden: true };
  const own = ownTeamCode ?? ranking[0]?.teamCode ?? 1;
  const teams = sampleRanking(ranking, own);
  const middle = Math.floor(teams.length / 2);
  switch (state) {
    case "first":
      return {
        ranking: placeOwn(teams, own, 0),
        ownTeamCode: own,
        hidden: false,
      };
    case "last":
      return {
        ranking: placeOwn(teams, own, teams.length - 1),
        ownTeamCode: own,
        hidden: false,
      };
    case "middle":
      return {
        ranking: placeOwn(teams, own, middle),
        ownTeamCode: own,
        hidden: false,
      };
    case "tie": {
      const placed = placeOwn(teams, own, middle);
      const tied = placed.map((team, index) =>
        index === middle + 1
          ? {
              ...team,
              rank: placed[middle]!.rank,
              score: placed[middle]!.score,
            }
          : team,
      );
      return { ranking: tied, ownTeamCode: own, hidden: false };
    }
    case "unranked":
      return {
        ranking: teams.filter((team) => team.teamCode !== own),
        ownTeamCode: own,
        hidden: false,
      };
  }
}
