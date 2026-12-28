import type { Problem, ScheduleEntry } from "../models";
import { contestParts, dayOf, partName, partsOfDay } from "./sections";
import { endAtMs, startAtMs } from "./temporal";

/**
 * With less than this left, an answer sent now cannot be corrected: it is the
 * wait between two answers in the finals. The API gives that wait only with
 * one problem's answers, so the clock keeps its own.
 */
export const lastCallMs = 20 * 60 * 1000;

const hourMinute = new Intl.DateTimeFormat("ja-JP", {
  timeZone: "Asia/Tokyo",
  hour: "numeric",
  minute: "2-digit",
});
const monthDay = new Intl.DateTimeFormat("ja-JP", {
  timeZone: "Asia/Tokyo",
  month: "numeric",
  day: "numeric",
});
/** "14:00", with the date in front of it on any other day than today. */
export function timeText(time: number, now: number): string {
  const text = hourMinute.format(time);
  return dayOf(time) === dayOf(now) ? text : `${monthDay.format(time)} ${text}`;
}

const pad = (value: number) => String(value).padStart(2, "0");

export type ContestClock = {
  /** The part it is now: a part of the contest, or the time around one. */
  name: string;
  /** The parts before and after it today, where there are any. */
  before?: string;
  after?: string;
  /** Time left of the part, as "2:14"; whole days when it is far away. */
  text: string;
  seconds?: string;
  /** When the part ends, as "17:00". */
  until?: string;
  /** Answers are being accepted. */
  running: boolean;
  /** Too late to correct an answer sent now. */
  lastCall: boolean;
  /** Less than a minute is left. */
  finalMinute: boolean;
};

type Slot = { name: string; until?: number; running?: boolean; edge?: boolean };

/** Today without gaps: before the start, the parts, the breaks, the end. */
function slotsOfDay(entries: readonly ScheduleEntry[], now: number): Slot[] {
  const today = partsOfDay(entries, now);
  const slots = today.flatMap<Slot>((part, index) => [
    {
      name: index ? "休憩" : "開始前",
      until: startAtMs(part),
      edge: !index,
    },
    {
      name: partName(part, entries) || "競技",
      until: endAtMs(part),
      running: true,
    },
  ]);
  // Neither a part begun on an earlier day nor the next day's start is today's.
  const running = contestParts(entries).find(
    (part) => startAtMs(part) <= now && now < endAtMs(part),
  );
  if (running && !today.includes(running))
    slots.unshift({ name: "競技", until: endAtMs(running), running: true });
  const next = contestParts(entries).find((part) => startAtMs(part) > now);
  slots.push(
    next && !today.includes(next)
      ? { name: "開始前", until: startAtMs(next), edge: true }
      : { name: "終了", edge: true },
  );
  return slots;
}

/** Everything the clock shows comes from the slot of the day it is now. */
export function contestClock(
  entries: readonly ScheduleEntry[],
  now: number,
): ContestClock {
  const slots = slotsOfDay(entries, now);
  const index = slots.findIndex((slot) => !slot.until || now < slot.until);
  const { name, until, running = false } = slots[index]!;
  // The end of the contest is not something to look at while solving.
  const neighbor = (slot?: Slot) =>
    slot && !slot.edge ? slot.name : undefined;
  const left = until ? until - now : 0;
  const seconds = Math.ceil(left / 1000);
  const days = Math.floor(seconds / 86400);
  return {
    name,
    before: neighbor(slots[index - 1]),
    after: neighbor(slots[index + 1]),
    ...(days >= 2
      ? { text: `${days}日` }
      : {
          text: `${Math.floor(seconds / 3600)}:${pad(Math.floor(seconds / 60) % 60)}`,
          seconds: pad(seconds % 60),
        }),
    until: until ? timeText(until, now) : undefined,
    running,
    lastCall: running && left <= lastCallMs,
    finalMinute: !!until && left < 60_000,
  };
}

export type ContestEvent = {
  key: string;
  at: number;
  time: string;
  what: string;
  /** What happens then: 開始, 終了 or 再提出できる. */
  verb: string;
  /** "9分後", only within the hour. */
  wait: string;
  to?: string;
};

/** What comes next, in order: parts of the contest and answers reopening. */
export function upcomingEvents(
  entries: readonly ScheduleEntry[],
  problems: readonly Problem[],
  now: number,
): ContestEvent[] {
  const events = [
    ...contestParts(entries).flatMap((part) => {
      const what = partName(part, entries) || "競技";
      return [
        { at: startAtMs(part), what, verb: "開始" },
        { at: endAtMs(part), what, verb: "終了" },
      ];
    }),
    ...problems.flatMap((problem) => {
      const { nextSubmittableAt, submissionStatus: status } = problem;
      const at = nextSubmittableAt ? Date.parse(nextSubmittableAt) : NaN;
      const until = status?.submittableUntil;
      if (
        !status?.isSubmittable ||
        !Number.isFinite(at) ||
        (until && at >= Date.parse(until)) ||
        (problem.score && problem.score.score >= problem.maxScore)
      )
        return [];
      return [
        {
          at,
          what: problem.title,
          verb: "再提出できる",
          to: `/problems/${problem.code}`,
        },
      ];
    }),
  ];
  return events
    .filter((event) => event.at > now)
    .sort((a, b) => a.at - b.at)
    .map((event) => {
      const minutes = Math.ceil((event.at - now) / 60_000);
      return {
        ...event,
        key: `${event.at}:${event.what}:${event.verb}`,
        time: timeText(event.at, now),
        wait: minutes <= 60 ? `${minutes}分後` : "",
      };
    });
}
