import type { Rank, ScheduleEntry } from "./models";

// The waves of the ranking: when each team earned its points. Time runs along
// the contest only; the breaks and nights between its sections are left out.

export type WaveTick = {
  label: string;
  position: number;
  /** Left out where the wave is narrow. */
  minor?: boolean;
};
/** SVG paths in a waveWidth x waveHeight box, and where the line ends. */
export type RankingWave = { line: string; area: string; endY: number };
export type RankingWaves = {
  /** By team code; teams without points have none. */
  waves: Map<number, RankingWave>;
  /** Positions from 0 to 1. */
  ticks: WaveTick[];
};

export const waveWidth = 288;
export const waveHeight = 32;
/** Room for the line's own width, and for its end dot. */
const inset = 4;
const samples = 120;
const hour = 3_600_000;
/** Early on the axis still covers this much, so one answer does not fill it. */
const shortestAxis = hour;
/** Each gain is spread over this part of the axis, to both sides. */
const spread = 1 / 24;

type Interval = { start: number; end: number };

/** The sections as separate intervals: sections may overlap or touch. */
function contestIntervals(entries: ScheduleEntry[]): Interval[] {
  const merged: Interval[] = [];
  for (const { start, end } of entries
    .map((entry) => ({
      start: Date.parse(entry.startAt),
      end: Date.parse(entry.endAt),
    }))
    .sort((a, b) => a.start - b.start)) {
    const last = merged.at(-1);
    if (last && start <= last.end) last.end = Math.max(last.end, end);
    else merged.push({ start, end });
  }
  return merged;
}

/** How much of the contest had passed at time; breaks do not count. */
function contestTime(intervals: Interval[], time: number): number {
  return intervals.reduce(
    (total, { start, end }) => total + Math.max(0, Math.min(time, end) - start),
    0,
  );
}

const jst = (time: number) => new Date(time + 9 * hour);
const jstDay = (time: number) => Math.floor((time + 9 * hour) / (24 * hour));

/** Days if the axis covers several, otherwise the full hours. */
function axisTicks(intervals: Interval[], length: number): WaveTick[] {
  const starts: { time: number; day: number }[] = [];
  const hours: number[] = [];
  for (const { start, end } of intervals) {
    for (let time = start; time < end;) {
      const day = jstDay(time);
      if (starts.at(-1)?.day !== day) starts.push({ time, day });
      time = (day + 1) * 24 * hour - 9 * hour;
    }
    for (let time = Math.ceil(start / hour) * hour; time < end; time += hour)
      hours.push(time);
  }
  const position = (time: number) => contestTime(intervals, time) / length;
  const days = starts
    .map(({ time }, index) => ({
      label: `${index + 1}日目`,
      position: position(time),
    }))
    .filter((tick) => tick.position < 1);
  if (days.length > 1) return days;
  const visible = hours.filter((time) => position(time) <= 1);
  // At most five labels fit above the wave.
  const step = Math.ceil(visible.length / 5);
  return visible
    .filter((_, index) => index % step === 0)
    .map((time, index) => ({
      label: `${jst(time).getUTCHours()}時`,
      position: position(time),
      minor: index % 2 === 1,
    }));
}

export function rankingWaves(
  ranking: Rank[],
  schedule: ScheduleEntry[],
): RankingWaves {
  const gains = ranking.flatMap((entry) => entry.scoreGains ?? []);
  if (!gains.length) return { waves: new Map(), ticks: [] };
  const times = gains.map((gain) => Date.parse(gain.at));
  const intervals = schedule.length
    ? contestIntervals(schedule)
    : [{ start: Math.min(...times), end: Math.max(...times) + 1 }];

  // The axis ends just after the last known gain rather than now: marks come
  // out later than their answers, so until now every team would seem to stop.
  const last = Math.max(
    shortestAxis,
    ...times.map((time) => contestTime(intervals, time)),
  );
  const length = last / (1 - spread);

  const heights = new Map<number, number[]>();
  for (const { teamCode, scoreGains } of ranking) {
    if (!scoreGains?.length) continue;
    const bumps = scoreGains.map((gain) => ({
      center: contestTime(intervals, Date.parse(gain.at)) / length,
      points: gain.points,
    }));
    heights.set(
      teamCode,
      Array.from({ length: samples + 1 }, (_, index) =>
        bumps.reduce(
          (sum, { center, points }) =>
            sum +
            points *
              Math.exp(-(((index / samples - center) / spread) ** 2) / 2),
          0,
        ),
      ),
    );
  }

  // One scale for all teams, so equal points make equal waves.
  const highest = Math.max(...[...heights.values()].flat());
  const base = waveHeight - inset;
  const waves = new Map(
    [...heights].map(([teamCode, values]) => {
      const points = values.map((value, index) => [
        (inset + (index / samples) * (waveWidth - 2 * inset)).toFixed(1),
        (base - (value / highest) * (base - inset)).toFixed(1),
      ]);
      const line = `M${points.map((point) => point.join(",")).join("L")}`;
      return [
        teamCode,
        {
          line,
          area: `${line}V${base}H${inset}Z`,
          endY: Number(points.at(-1)![1]),
        },
      ];
    }),
  );
  const edge = inset / waveWidth;
  return {
    waves,
    ticks: axisTicks(intervals, length).map((tick) => ({
      ...tick,
      position: edge + tick.position * (1 - 2 * edge),
    })),
  };
}
