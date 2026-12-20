import type {
  Instant,
  KnowledgeCheckId,
  OptionId,
  QuestionId,
  QuizAttemptId,
} from "../common";

/**
 * CD-28 names these types but not their fields. The fields are provisional (G-UI-4) and
 * follow the columns of SDD_04a; `README.md` lists the ones that are not a column.
 */
export interface QuestionView {
  id: QuestionId;
  stem: string;
  options: { id: OptionId; label: string }[];
}

export interface AttemptSummary {
  id: QuizAttemptId;
  attemptNo: number;
  submittedAt: Instant;
  /** 0 to 100. */
  scorePct: number;
  /** Only the first attempt counts (FR-81). */
  isScoreOfRecord: boolean;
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
  isCorrect: boolean;
  correctOptionId: OptionId;
  explanation: string;
  reinforcement: string;
  /** The sprint ticket where it applied (FR-80). */
  appliedIn?: { ticketKey: string; title: string };
}
