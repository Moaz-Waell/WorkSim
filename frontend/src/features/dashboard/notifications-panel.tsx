"use client";

import Link from "next/link";

import { Skeleton } from "@/components/patterns/skeleton";
import { en } from "@/content/strings/en";
import { format } from "@/content/strings/format";
import type { NotificationView, TimeZone } from "@/lib/api/contracts";
import { useNotifications } from "@/lib/api/query/use-notifications";
import { useShownError } from "@/lib/api/query/use-shown-error";
import { cn } from "@/lib/utils";

import { useDrawings } from "./drawings-context";
import { formatMoment } from "./format";
import { LoadError, Panel } from "./panel";

/** R9: the notification centre with the rest comes in P8.1. */
const SHOWN = 5;

interface RowProps {
  notification: NotificationView;
  zone: TimeZone;
}

function Row({ notification, zone }: RowProps) {
  const { type, title, linkPath, createdAt, readAt } = notification;
  const { notifications: icons } = useDrawings();
  return (
    <li>
      <Link
        href={linkPath}
        prefetch={false}
        className="flex items-start gap-3 px-4 py-3 hover:bg-surface-sunken focus-visible:-outline-offset-2 active:bg-primary-soft"
      >
        <span
          className={cn("shrink-0", readAt ? "text-ink-muted" : "text-primary")}
        >
          {icons[type]}
        </span>
        <span className="grid min-w-0 flex-1 gap-0.5">
          <span
            className={cn(
              "break-words",
              readAt ? "type-body" : "type-body-strong",
            )}
          >
            {title}
          </span>
          <span className="type-mono-sm flex flex-wrap justify-between gap-x-3 text-ink-muted">
            <time dateTime={createdAt}>{formatMoment(createdAt, zone)}</time>
            {!readAt && (
              <span className="flex items-center gap-1.5 text-primary">
                <span
                  aria-hidden
                  className="size-1.5 rounded-pill bg-primary"
                />
                {en["inbox.unread"]}
              </span>
            )}
          </span>
        </span>
      </Link>
    </li>
  );
}

export function NotificationsPanel({ zone }: { zone: TimeZone }) {
  const inbox = useNotifications();
  const error = useShownError(inbox);
  const { items = [], unreadCount = 0 } = inbox.data ?? {};
  return (
    <Panel
      title={en["inbox.title"]}
      note={
        unreadCount > 0 && (
          <span className="type-mono-sm text-ink-muted">
            {format(en["inbox.unreadCount"], { count: unreadCount })}
          </span>
        )
      }
    >
      {error ? (
        <LoadError
          cause={en["loadError.inbox"]}
          error={error}
          retrying={inbox.isFetching}
          onRetry={() => void inbox.refetch()}
        />
      ) : !inbox.data ? (
        <div className="min-h-64 p-4">
          <Skeleton variant="text" count={6} />
        </div>
      ) : items.length === 0 ? (
        <p className="px-4 py-4 text-ink-muted">{en["inbox.empty"]}</p>
      ) : (
        <ul className="divide-y divide-line">
          {items.slice(0, SHOWN).map((notification) => (
            <Row
              key={notification.id}
              notification={notification}
              zone={zone}
            />
          ))}
        </ul>
      )}
    </Panel>
  );
}
