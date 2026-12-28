import type { ScheduleEntry } from "../models";
import { endAtMs, startAtMs } from "./temporal";

const japaneseDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Tokyo",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
/** The day in Japan, as "2026-09-26". */
export const dayOf = (time: number) => japaneseDate.format(time);

/**
 * The parts the contest is played in, in order. A section that spans others,
 * such as "both" over two days, is a grouping of problems and not a part.
 */
export function contestParts(
  entries: readonly ScheduleEntry[],
): ScheduleEntry[] {
  const spans = (outer: ScheduleEntry, inner: ScheduleEntry) =>
    startAtMs(outer) <= startAtMs(inner) &&
    endAtMs(inner) <= endAtMs(outer) &&
    endAtMs(outer) - startAtMs(outer) > endAtMs(inner) - startAtMs(inner);
  return entries
    .filter((entry) => !entries.some((other) => spans(entry, other)))
    .sort((a, b) => startAtMs(a) - startAtMs(b));
}

/** The parts that start on the same day in Japan as the given time. */
export function partsOfDay(
  entries: readonly ScheduleEntry[],
  time: number,
): ScheduleEntry[] {
  return contestParts(entries).filter(
    (part) => dayOf(startAtMs(part)) === dayOf(time),
  );
}

/** What a part is called on its own day; "" when the day has only one. */
export function partName(
  entry: ScheduleEntry,
  entries: readonly ScheduleEntry[],
): string {
  const day = partsOfDay(entries, startAtMs(entry));
  const index = day.findIndex((part) => part.name === entry.name);
  if (index < 0 || day.length < 2) return "";
  return day.length === 2 ? ["前半", "後半"][index]! : `第${index + 1}部`;
}
