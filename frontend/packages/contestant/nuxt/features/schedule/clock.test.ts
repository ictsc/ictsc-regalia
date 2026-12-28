import { describe, expect, it } from "vitest";
import type { Problem } from "../models";
import { contestClock, upcomingEvents } from "./clock";

const entry = (name: string, startAt: string, endAt: string) => ({
  name,
  startAt: `2026-09-${startAt}:00+09:00`,
  endAt: `2026-09-${endAt}:00+09:00`,
});
const entries = [
  entry("morning", "26T09:00", "26T12:00"),
  entry("afternoon", "26T13:00", "26T17:00"),
  entry("tomorrow", "27T09:00", "27T17:00"),
];
const at = (time: string) => Date.parse(`2026-09-${time}+09:00`);

describe("contestClock", () => {
  it("counts down to the end of the part it is now", () => {
    expect(contestClock(entries, at("26T10:00:00"))).toEqual({
      name: "前半",
      before: undefined,
      after: "休憩",
      text: "2:00",
      seconds: "00",
      until: "12:00",
      running: true,
      lastCall: false,
      finalMinute: false,
    });
    expect(contestClock(entries, at("26T14:45:26"))).toMatchObject({
      name: "後半",
      before: "休憩",
      text: "2:14",
      seconds: "34",
      until: "17:00",
    });
  });

  it("counts down to the next part before the start and in a break", () => {
    expect(contestClock(entries, at("26T08:00:00"))).toMatchObject({
      name: "開始前",
      after: "前半",
      text: "1:00",
      running: false,
    });
    expect(contestClock(entries, at("26T12:30:00"))).toMatchObject({
      name: "休憩",
      before: "前半",
      after: "後半",
      text: "0:30",
      until: "13:00",
      running: false,
    });
  });

  it("tells when an answer can no longer be corrected", () => {
    expect(contestClock(entries, at("26T16:39:59")).lastCall).toBe(false);
    expect(contestClock(entries, at("26T16:40:00")).lastCall).toBe(true);
    expect(contestClock(entries, at("26T16:59:01"))).toMatchObject({
      finalMinute: true,
      text: "0:00",
      seconds: "59",
    });
  });

  it("counts down to the next day once today is over", () => {
    expect(contestClock(entries, at("26T17:30:00"))).toMatchObject({
      name: "開始前",
      text: "15:30",
      until: "9/27 9:00",
      running: false,
    });
  });

  it("shows whole days while the start is far away", () => {
    const clock = contestClock(entries, at("20T09:00:00"));
    expect(clock).toMatchObject({ name: "開始前", text: "6日" });
    expect(clock.seconds).toBeUndefined();
  });

  it("ends with the contest", () => {
    expect(contestClock(entries, at("27T17:00:00"))).toMatchObject({
      name: "終了",
      text: "0:00",
      until: undefined,
      running: false,
    });
    expect(contestClock([], at("27T17:00:00")).name).toBe("終了");
  });

  it("counts a part begun on an earlier day", () => {
    expect(
      contestClock([entry("long", "26T09:00", "28T17:00")], at("27T12:00:00")),
    ).toMatchObject({ name: "競技", text: "29:00", running: true });
  });
});

describe("upcomingEvents", () => {
  const problem = (overrides: Partial<Problem>): Problem => ({
    code: "A01",
    title: "問題",
    category: "",
    maxScore: 100,
    submissionableSchedules: [entries[1]!],
    submissionStatus: {
      isSubmittable: true,
      submittableUntil: entries[1]!.endAt,
    },
    nextSubmittableAt: "2026-09-26T14:09:00+09:00",
    ...overrides,
  });
  const names = (problems: Problem[]) =>
    upcomingEvents(entries, problems, at("26T14:00:00")).map(
      ({ time, what, verb, wait }) => [time, what, verb, wait],
    );

  it("puts parts and reopening answers in one order", () => {
    expect(names([problem({})])).toEqual([
      ["14:09", "問題", "再提出できる", "9分後"],
      ["17:00", "後半", "終了", ""],
      ["9/27 9:00", "競技", "開始", ""],
      ["9/27 17:00", "競技", "終了", ""],
    ]);
  });

  it("leaves out answers that cannot be sent again or need not be", () => {
    const only = names([]);
    expect(
      names([
        problem({ submissionStatus: { isSubmittable: false } }),
        problem({ nextSubmittableAt: "2026-09-26T17:05:00+09:00" }),
        problem({
          score: { markedScore: 100, penalty: 0, score: 100, maxScore: 100 },
        }),
      ]),
    ).toEqual(only);
  });
});
