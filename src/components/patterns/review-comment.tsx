import { Avatar } from "@/components/ui/avatar";
import { en } from "@/content/strings/en";
import type { CommentView } from "@/lib/api/contracts";

import { AiBadge } from "./ai-badge";
import { StatusChip } from "./status-chip";

interface ReviewCommentProps {
  comment: CommentView;
  /** Who wrote the replies. */
  learner: string;
}

/** A comment of the Tech Lead on one line, with its thread (UI-46). */
export function ReviewComment({ comment, learner }: ReviewCommentProps) {
  const { filePath, line, severity, body, replies } = comment;
  return (
    <article className="min-w-0 border border-line-strong bg-surface">
      <p className="type-mono max-w-none border-b border-line-strong bg-surface-sunken px-3 py-1.5 break-words text-ink-muted">
        {filePath}:{line}
      </p>
      <div className="grid gap-2 p-3">
        <div className="flex flex-wrap items-center gap-2">
          <Avatar agent="tech_lead" size="sm" decorative />
          <span className="type-body-strong">{en["role.tech_lead"]}</span>
          <AiBadge />
          <StatusChip status={`severity.${severity}`} />
        </div>
        <p>{body}</p>
      </div>
      {replies.length > 0 && (
        <ul className="border-t border-line">
          {replies.map((reply) => (
            <li key={reply.createdAt} className="grid gap-2 p-3">
              <span className="flex items-center gap-2">
                <Avatar name={learner} size="sm" decorative />
                <span className="type-body-strong">{learner}</span>
              </span>
              <p>{reply.body}</p>
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}
