import { Skeleton } from "@/components/patterns/skeleton";

import { BarFrame } from "./bar-frame";
import { RailFrame } from "./nav-rail";

/** The frame of a shell with nothing of the user in it, while the session loads. */
export function PendingShell({ compact }: { compact?: boolean }) {
  return (
    <>
      <BarFrame />
      <div className="flex">
        <RailFrame compact={compact} />
        <main id="main" tabIndex={-1} className="min-w-0 flex-1 p-6">
          <Skeleton variant="text" className="max-w-140" />
        </main>
      </div>
    </>
  );
}
