import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

import { HeadlineReveal } from "./motion/headline-reveal";

/** The content width of the marketing pages (§2.4). */
export const CONTENT = "mx-auto w-full max-w-[1200px] px-6 max-md:px-4";

interface SectionProps {
  id: string;
  title: string;
  intro: string;
  className?: string;
  /** The headline comes in line by line. For two headlines of the page only (R2). */
  reveal?: boolean;
  children: ReactNode;
}

/** A part of the landing page with its heading. Links into the page move the focus there. */
export function Section({
  id,
  title,
  intro,
  className,
  reveal = false,
  children,
}: SectionProps) {
  return (
    <section aria-labelledby={id} data-section={id} className={className}>
      <div className={CONTENT}>
        <h2
          id={id}
          tabIndex={-1}
          className="type-display-lg max-w-200 scroll-mt-20"
        >
          {title}
        </h2>
        {reveal && <HeadlineReveal id={id} />}
        <p className="type-body-lg mt-3 text-ink-muted">{intro}</p>
        {children}
      </div>
    </section>
  );
}

/** A quiet link in the header, the footer or the text of the landing page. */
export const textLink = (className?: string) =>
  cn(
    "rounded-xs text-ink underline-offset-4 hover:text-primary hover:underline",
    className,
  );
