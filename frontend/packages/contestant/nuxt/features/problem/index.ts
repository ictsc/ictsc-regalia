import { expectData, type ApiClient } from "@ictsc/api";
import type {
  Problem,
  ScoreModel,
  SubmissionStatus,
  ScheduleEntry,
} from "../models";

export type { Problem } from "../models";

export async function fetchProblems(client: ApiClient): Promise<Problem[]> {
  const [problemResponse, sectionResponse] = await Promise.all([
    client.GET("/api/v1/contestant/problems").then(expectData),
    client.GET("/api/v1/contestant/sections").then(expectData),
  ]);
  const schedules = new Map<string, ScheduleEntry>(
    sectionResponse.sections.map((section) => [
      section.slug,
      {
        name: section.slug,
        startAt: section.beginning,
        endAt: section.ending,
      },
    ]),
  );
  return problemResponse.problems.map((problem) => ({
    code: problem.code,
    title: problem.title,
    maxScore: problem.max_score,
    category: problem.category,
    sectionSlug: problem.section_slug,
    score: problem.score == null ? undefined : mapScore(problem.score),
    submissionableSchedules: schedules.has(problem.section_slug)
      ? [schedules.get(problem.section_slug)!]
      : [],
    submissionStatus: mapSubmissionStatus(problem.submission_status),
    nextSubmittableAt: problem.next_submittable_at ?? undefined,
  }));
}

export type ProblemDetail = {
  code: string;
  title: string;
  category: string;
  maxScore: number;
  redeployable: boolean;
  /** Redeploys without a penalty; null when no number decides it. */
  penaltyThreshold: number | null;
  body: string;
  submissionStatus?: SubmissionStatus;
  /** Answer characters allowed, not counting line breaks. */
  answerMaxLength: number;
  allowAttachments: boolean;
};

export async function fetchProblem(
  client: ApiClient,
  code: string,
): Promise<ProblemDetail> {
  const response = expectData(
    await client.GET("/api/v1/contestant/problems/{problem_code}", {
      params: { path: { problem_code: code } },
    }),
  );
  const problem = response.problem;
  return {
    code: problem.code,
    title: problem.title,
    category: problem.category,
    maxScore: problem.max_score,
    redeployable: problem.deployment.redeployable,
    penaltyThreshold: problem.deployment.penalty_threshold,
    body: problem.body,
    submissionStatus: mapSubmissionStatus(problem.submission_status),
    answerMaxLength: problem.answer_max_length,
    allowAttachments: problem.allow_attachments,
  };
}

function mapScore(score: {
  marked_score: number;
  penalty: number;
  score: number;
  max_score: number;
}): ScoreModel {
  return {
    markedScore: score.marked_score,
    penalty: score.penalty,
    score: score.score,
    maxScore: score.max_score,
  };
}

function mapSubmissionStatus(status: {
  is_submittable: boolean;
  submittable_from: string | null;
  submittable_until: string | null;
}): SubmissionStatus {
  return {
    isSubmittable: status.is_submittable,
    submittableFrom: status.submittable_from ?? undefined,
    submittableUntil: status.submittable_until ?? undefined,
  };
}
