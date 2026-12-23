import type {
  AnswerFeedback,
  AnswerRequest,
  AttemptView,
  KnowledgeCheckId,
  QuizAttemptId,
} from "../contracts";

/** CD-28b `QuizRouter` (I-75). */
export interface QuizApi {
  currentAttempt(checkId: KnowledgeCheckId): Promise<AttemptView>;
  answer(
    attemptId: QuizAttemptId,
    body: AnswerRequest,
  ): Promise<AnswerFeedback>;
  startRetake(checkId: KnowledgeCheckId): Promise<QuizAttemptId>;
}
