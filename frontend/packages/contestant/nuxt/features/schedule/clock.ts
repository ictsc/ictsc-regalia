import type { ScheduleEntry } from "../models";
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

const pad = (value: number) => String(value).padStart(2, "0");

export type ContestClock = {
  /** What the time left is of: a part of the day, or the day itself. */
  name: string;
  /** Hours and minutes left, as "2:14"; whole days from two days away. */
  text: string;
  /** Absent when the time left is given in days. */
  seconds?: string;
  /** When the count ends, as "17:00" or, on another day, "9/1 0:00". */
  until?: string;
  /** Too late to correct an answer sent now. */
  lastCall: boolean;
  /** Less than a minute is left. */
  finalMinute: boolean;
};

type Count = {
  name: string;
  left: number;
  until?: number;
  /** Answers are being accepted. */
  running?: boolean;
};

/** A day of several parts counts one part or break at a time. */
function countOfParts(
  parts: readonly ScheduleEntry[],
  now: number,
): Count | undefined {
  const index = parts.findIndex((part) => now < endAtMs(part));
  if (index < 0) return undefined;
  const part = parts[index]!;
  const running = startAtMs(part) <= now;
  const until = running ? endAtMs(part) : startAtMs(part);
  return {
    name: running ? partName(index, parts.length) : index ? "休憩" : "開始前",
    left: until - now,
    until,
    running,
  };
}

/** Otherwise the whole of today, or what comes next. */
function countOfDay(entries: readonly ScheduleEntry[], now: number): Count {
  const parts = contestParts(entries);
  const today = partsOfDay(entries, now);
  if (today.length) {
    const left = today.reduce(
      (total, part) =>
        total + Math.max(0, endAtMs(part) - Math.max(now, startAtMs(part))),
      0,
    );
    const started = today.some((part) => startAtMs(part) <= now);
    return {
      name: !left ? "本日終了" : started ? "本日の残り時間" : "本日の競技時間",
      left,
      until: left ? Math.max(...today.map(endAtMs)) : undefined,
      running: started && left > 0,
    };
  }

  // A part that started on an earlier day and is still running.
  const running = parts.find(
    (part) => startAtMs(part) <= now && now < endAtMs(part),
  );
  if (running) {
    const until = endAtMs(running);
    return { name: "競技終了まで", left: until - now, until, running: true };
  }

  const next = parts.find((part) => startAtMs(part) > now);
  return next
    ? {
        name: "次の競技開始まで",
        left: startAtMs(next) - now,
        until: startAtMs(next),
      }
    : { name: "競技終了", left: 0 };
}

/** Show what is left of the competition, by the day in Japan. */
export function contestClock(
  entries: readonly ScheduleEntry[],
  now: number,
): ContestClock {
  const today = partsOfDay(entries, now);
  const { name, left, until, running } =
    (today.length > 1 ? countOfParts(today, now) : undefined) ??
    countOfDay(entries, now);
  const total = Math.floor(left / 1000);
  const days = Math.floor(total / 86400);
  const sameDay = until != null && dayOf(until) === dayOf(now);
  return {
    name,
    ...(days >= 2
      ? { text: `${days}日` }
      : {
          text: `${Math.floor(total / 3600)}:${pad(Math.floor(total / 60) % 60)}`,
          seconds: pad(total % 60),
        }),
    until:
      until == null
        ? undefined
        : sameDay
          ? hourMinute.format(until)
          : `${monthDay.format(until)} ${hourMinute.format(until)}`,
    lastCall: !!running && left < lastCallMs,
    finalMinute: left > 0 && left < 60_000,
  };
}
