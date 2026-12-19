import type { ReactNode } from "react";

import { EmptyState } from "@/components/patterns/empty-state";
import { buttonStyles } from "@/components/ui/button-styles";

interface SystemMessageProps {
  illustration: ReactNode;
  message: string;
  /** One or two links. */
  children?: ReactNode;
}

/** A page that says one thing and shows the way on (§3.14). */
export function SystemMessage({
  illustration,
  message,
  children,
}: SystemMessageProps) {
  return (
    <EmptyState
      variant="page"
      illustration={illustration}
      message={message}
      action={<div className="flex min-h-10 flex-wrap gap-3">{children}</div>}
    />
  );
}

/**
 * A plain anchor on purpose: these pages are sent along with every other one, and loading
 * the next page afresh is the safer way out of them.
 */
export function SystemLink({
  href,
  variant = "secondary",
  children,
}: {
  href: string;
  variant?: "primary" | "secondary";
  children: ReactNode;
}) {
  return (
    <a
      href={href}
      tabIndex={0}
      className={buttonStyles({ variant, size: "lg" })}
    >
      {children}
    </a>
  );
}
