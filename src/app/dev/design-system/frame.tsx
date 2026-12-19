import type { ReactNode } from "react";

import { THEMES } from "./specimens";

export function Section({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="grid scroll-mt-4 gap-x-8 gap-y-6 border-t border-line-strong py-10 lg:grid-cols-[160px_minmax(0,1fr)]"
    >
      <h2 id={`${id}-title`} className="type-heading-lg">
        {title}
      </h2>
      <div className="grid min-w-0 gap-6">{children}</div>
    </section>
  );
}

/** Renders the same content in both themes, side by side. */
export function ThemePair({ children }: { children: () => ReactNode }) {
  return (
    <div className="grid border border-line-strong lg:grid-cols-2">
      {THEMES.map(({ theme, label }) => (
        <div
          key={theme}
          data-theme-panel={theme}
          className={`${theme} min-w-0 bg-canvas p-4 pb-6 text-ink`}
        >
          <h3 className="type-label mb-4 text-ink-muted">{label}</h3>
          <div className="grid gap-5">{children()}</div>
        </div>
      ))}
    </div>
  );
}

/** A caption over one group of specimens. */
export function Group({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="min-w-0">
      <p className="type-mono-sm mb-2 text-ink-muted">{title}</p>
      {children}
    </div>
  );
}
