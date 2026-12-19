"use client";

import { MESSAGE_KINDS } from "@/components/patterns/message-kinds";
import { en } from "@/content/strings/en";
import { useRecentMessages } from "@/lib/messages/recent-messages";
import { cn } from "@/lib/utils";

const time = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
});

/** Every toast of this visit, newest first (§2.9). */
export default function HelpPanel() {
  const messages = useRecentMessages((state) => state.messages);
  return (
    <section aria-labelledby="recent-messages">
      <h2
        id="recent-messages"
        className="type-heading-sm border-b border-line px-4 py-3"
      >
        {en["help.recentMessages"]}
      </h2>
      {messages.length === 0 ? (
        <p className="px-4 py-4 text-ink-muted">{en["help.noMessages"]}</p>
      ) : (
        <ol
          // A list that scrolls has to be reachable without a pointer.
          // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
          tabIndex={0}
          aria-labelledby="recent-messages"
          className="max-h-80 divide-y divide-line overflow-y-auto focus-visible:-outline-offset-2"
        >
          {messages.map(({ id, kind, text, at }) => {
            const { icon: KindIcon, ink } = MESSAGE_KINDS[kind];
            return (
              <li key={id} className="flex items-start gap-2.5 px-4 py-2.5">
                <KindIcon
                  size={20}
                  aria-hidden
                  className={cn("shrink-0", ink)}
                />
                <p className="min-w-0 flex-1 break-words">
                  <span className="sr-only">{en[`toast.${kind}`]}: </span>
                  {text}
                </p>
                <time
                  dateTime={new Date(at).toISOString()}
                  className="type-mono-sm mt-0.5 shrink-0 text-ink-muted"
                >
                  {time.format(at)}
                </time>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
