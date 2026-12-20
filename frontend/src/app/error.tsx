"use client";

import {
  ErrorBoundaryView,
  type BoundaryProps,
} from "@/features/shell/error-boundary";

/** S-71 for an error in a shell, or on a page without one. */
export default function RootError(props: BoundaryProps) {
  return (
    <main id="main" tabIndex={-1} className="px-6 py-12 max-md:px-4">
      <ErrorBoundaryView {...props} />
    </main>
  );
}
