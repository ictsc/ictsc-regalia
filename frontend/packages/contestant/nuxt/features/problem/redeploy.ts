/** What the API tells contestants about a problem's redeploy rule. */
export type RedeployRule = {
  redeployable: boolean;
  /** Redeploys without a penalty; null when the staff decide the penalty. */
  penaltyThreshold: number | null;
};

/**
 * What one more redeploy means for the score. The penalty is set by the number
 * of redeploys when the next answer is submitted, so it is only an estimate.
 * The count is null while the latest deployments are unknown.
 */
export function redeployNotice(
  { redeployable, penaltyThreshold }: RedeployRule,
  deploymentCount: number | null,
): string {
  if (!redeployable) return "この問題は再展開できません。";
  if (penaltyThreshold === null)
    return "減点の扱いは運営が判断します。問題文とルールを確認してください。";
  if (deploymentCount === null)
    return "最新の再展開の回数を確認できないため、減点の見込みを表示できません。";
  const estimate =
    deploymentCount + 1 > penaltyThreshold
      ? "再展開すると、次の提出に減点が付く見込みです。"
      : "再展開しても、次の提出に減点は付かない見込みです。";
  return `${estimate}チームの別の人が同時に再展開すると変わることがあります。`;
}
