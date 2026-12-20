import type {
  CommentId,
  PrView,
  PullRequestId,
  ReplyRequest,
  WorkingCopyId,
} from "../contracts";

/** CD-28b `ReviewRouter`. */
export interface ReviewApi {
  submit(copyId: WorkingCopyId): Promise<PrView>;
  pullRequest(prId: PullRequestId): Promise<PrView>;
  reply(commentId: CommentId, body: ReplyRequest): Promise<void>;
  resolve(commentId: CommentId): Promise<void>;
  withdraw(prId: PullRequestId): Promise<void>;
}
