import { describe, expect, it } from "vitest";
import type { Rank } from "./models";
import { rankingWaves, waveHeight } from "./ranking-wave";

const team = (teamCode: number, ...gains: [string, number][]): Rank => ({
  rank: teamCode,
  teamCode,
  teamName: `team-${teamCode}`,
  organization: "ICTSC",
  score: gains.reduce((sum, [, points]) => sum + points, 0),
  scoreGains: gains.map(([at, points]) => ({ at: `${at}:00+09:00`, points })),
});
const section = (startAt: string, endAt: string) => ({
  name: "s",
  startAt: `${startAt}:00+09:00`,
  endAt: `${endAt}:00+09:00`,
});
/** Where along the axis (0 to 1) a wave is highest, and its height there. */
const peak = (line: string) => {
  const points = line
    .slice(1)
    .split("L")
    .map((point) => point.split(",").map(Number));
  const top = Math.min(...points.map(([, y]) => y!));
  const index = points.findIndex(([, y]) => y === top);
  return { at: index / (points.length - 1), height: waveHeight - top };
};

describe("rankingWaves", () => {
  const day = [section("2026-09-01T10:00", "2026-09-01T17:00")];

  it("stands highest where the points were earned", () => {
    const { waves } = rankingWaves(
      [
        team(1, ["2026-09-01T11:00", 200], ["2026-09-01T14:00", 100]),
        team(2, ["2026-09-01T12:00", 100]),
      ],
      day,
    );
    const first = peak(waves.get(1)!.line);
    const second = peak(waves.get(2)!.line);
    expect(first.at).toBeLessThan(second.at);
    expect(first.height).toBeGreaterThan(second.height);
  });

  it("draws nothing for a team without points", () => {
    const { waves } = rankingWaves(
      [team(1, ["2026-09-01T11:00", 200]), team(2)],
      day,
    );
    expect([...waves.keys()]).toEqual([1]);
    expect(rankingWaves([team(2)], day)).toEqual({
      waves: new Map(),
      ticks: [],
    });
  });

  it("labels the hours of a one-day contest", () => {
    const { ticks } = rankingWaves([team(1, ["2026-09-01T12:30", 10])], day);
    expect(ticks.map((tick) => tick.label)).toEqual(["10時", "11時", "12時"]);
  });

  it("leaves breaks out and labels the days of a longer one", () => {
    const { ticks } = rankingWaves(
      [team(1, ["2026-09-01T11:00", 10], ["2026-09-02T12:00", 10])],
      [
        section("2026-09-01T10:00", "2026-09-01T12:00"),
        section("2026-09-01T13:00", "2026-09-01T15:00"),
        section("2026-09-02T10:00", "2026-09-02T17:00"),
        // Overlaps the others, as a section for problems open on both days.
        section("2026-09-01T10:00", "2026-09-01T12:00"),
      ],
    );
    expect(ticks.map((tick) => tick.label)).toEqual(["1日目", "2日目"]);
    // Four of the six hours until the last gain are on the first day.
    expect(ticks[1]!.position).toBeCloseTo(0.64, 1);
  });

  it("does without a schedule", () => {
    const { waves } = rankingWaves([team(1, ["2026-09-01T11:00", 10])], []);
    expect(waves.get(1)!.line).not.toContain("NaN");
  });
});
