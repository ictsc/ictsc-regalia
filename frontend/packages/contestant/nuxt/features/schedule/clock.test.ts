import { describe, expect, it } from "vitest";
import { contestClock } from "./clock";

const entry = (name: string, startAt: string, endAt: string) => ({
  name,
  startAt: `2026-09-${startAt}:00+09:00`,
  endAt: `2026-09-${endAt}:00+09:00`,
});
/** A first day in two parts, a second in one. */
const entries = [
  entry("morning", "26T09:00", "26T12:00"),
  entry("afternoon", "26T13:00", "26T17:00"),
  entry("tomorrow", "27T09:00", "27T17:00"),
];
const at = (time: string) => Date.parse(`2026-09-${time}+09:00`);
const clock = (time: string, list = entries) => contestClock(list, at(time));

describe("contestClock", () => {
  it("counts the part it is now on a day of several parts", () => {
    expect(clock("26T10:00:00")).toEqual({
      name: "前半",
      text: "2:00",
      seconds: "00",
      until: "12:00",
      lastCall: false,
      finalMinute: false,
    });
    expect(clock("26T14:45:26")).toMatchObject({
      name: "後半",
      text: "2:14",
      seconds: "34",
      until: "17:00",
    });
    expect(clock("26T08:00:00")).toMatchObject({
      name: "開始前",
      text: "1:00",
      until: "9:00",
    });
    expect(clock("26T12:30:00")).toMatchObject({
      name: "休憩",
      text: "0:30",
      until: "13:00",
    });
    expect(clock("26T17:30:00")).toMatchObject({
      name: "本日終了",
      text: "0:00",
      until: undefined,
    });
  });

  it("counts the whole day when it has one part", () => {
    expect(clock("27T08:00:00")).toMatchObject({
      name: "本日の競技時間",
      text: "8:00",
      until: "17:00",
    });
    expect(clock("27T14:46:12")).toMatchObject({
      name: "本日の残り時間",
      text: "2:13",
      seconds: "48",
      until: "17:00",
    });
  });

  it("leaves a section that spans others out of the count", () => {
    const both = entry("both", "26T09:00", "27T17:00");
    expect(clock("27T16:00:00", [...entries, both])).toMatchObject({
      name: "本日の残り時間",
      text: "1:00",
    });
  });

  it("tells when an answer can no longer be corrected", () => {
    expect(clock("26T16:40:00").lastCall).toBe(false);
    expect(clock("26T16:40:01").lastCall).toBe(true);
    expect(clock("26T16:59:01")).toMatchObject({
      finalMinute: true,
      text: "0:00",
      seconds: "59",
    });
    // The wait before a start is not a time to answer in.
    expect(clock("26T12:50:00").lastCall).toBe(false);
  });

  it("dates the end of a count that runs into another day", () => {
    expect(clock("25T17:30:00")).toMatchObject({
      name: "次の競技開始まで",
      text: "15:30",
      until: "9/26 9:00",
    });
    expect(
      clock("27T12:00:00", [entry("long", "26T09:00", "28T17:00")]),
    ).toMatchObject({
      name: "競技終了まで",
      text: "29:00",
      until: "9/28 17:00",
    });
  });

  it("shows whole days from two days away", () => {
    const far = clock("20T09:00:00");
    expect(far).toMatchObject({ name: "次の競技開始まで", text: "6日" });
    expect(far.seconds).toBeUndefined();
  });

  it("ends with the contest", () => {
    expect(clock("28T09:00:00")).toMatchObject({
      name: "競技終了",
      text: "0:00",
      until: undefined,
      lastCall: false,
    });
    expect(clock("27T17:00:00", []).name).toBe("競技終了");
  });
});
