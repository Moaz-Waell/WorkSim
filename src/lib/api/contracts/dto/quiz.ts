import type {
  Instant,
  KnowledgeCheckId,
  OptionId,
  QuestionId,
  QuizAttemptId,
} from "../common";

/**
 * CD-28 names these types but not their fields, so the fields are proposed from the SRS and
 * the screens (gap G-UI-4).
 */
export interface QuestionView {
  id: QuestionId;
  text: string;
  options: { id: OptionId; text: string }[];
}

export interface AttemptSummary {
  id: QuizAttemptId;
  submittedAt: Instant;
  /** 0 to 100. */
  score: number;
  /** Only the first attempt counts (FR-81). */
  ofRecord: boolean;
}

/** The next open question, or the results once the attempt is submitted (I-75). */
export type AttemptView = {
  checkId: KnowledgeCheckId;
  attemptId: QuizAttemptId;
  questionCount: number;
} & (
  | { status: "in_progress"; answeredCount: number; question: QuestionView }
  | { status: "submitted"; history: AttemptSummary[] }
);

export interface AnswerRequest {
  questionId: QuestionId;
  optionId: OptionId;
}

export interface AnswerFeedback {
  correct: boolean;
  correctOptionId: OptionId;
  explanation: string;
  /** The sprint ticket where it applied (FR-80). */
  appliedIn?: { ticketKey: string; title: string };
}
