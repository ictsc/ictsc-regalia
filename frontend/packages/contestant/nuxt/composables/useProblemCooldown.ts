import { remainingCooldownSeconds } from "../features/problem/cooldown";

export function useProblemCooldown() {
  /**
   * The demo's clock stands still, so an answer can be newer than it. The
   * wait is then counted from the answer and never exceeds the interval.
   */
  const remainingSeconds = (
    nextSubmittableAt: string | number | undefined,
    now: number,
    lastSubmittedAt?: string,
  ) => {
    const submitted = lastSubmittedAt ? Date.parse(lastSubmittedAt) : NaN;
    return remainingCooldownSeconds(
      nextSubmittableAt,
      submitted > now ? submitted : now,
    );
  };
  const remainingMinutes = (...wait: Parameters<typeof remainingSeconds>) =>
    Math.ceil(remainingSeconds(...wait) / 60);

  return { remainingMinutes, remainingSeconds };
}
