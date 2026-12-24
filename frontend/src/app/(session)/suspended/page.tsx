import type { Metadata } from "next";

import { EmptyState } from "@/components/patterns/empty-state";
import { errors } from "@/content/strings/errors";
import { DeskLampOff } from "@/design/illustrations/desk-lamp-off";
import { SuspendedSignOut } from "@/features/auth/suspended";
import { BarFrame } from "@/features/shell/bar-frame";

export const metadata: Metadata = {
  title: "Account suspended",
  robots: { index: false },
};

/** S-73 (FR-100). The logo is no link here: signing out is the only way on. */
export default function SuspendedPage() {
  return (
    <>
      <BarFrame />
      <main id="main" tabIndex={-1} className="px-6 py-12 max-md:px-4">
        <EmptyState
          variant="page"
          illustration={<DeskLampOff />}
          message={errors.AccountSuspended}
          action={<SuspendedSignOut />}
        />
      </main>
    </>
  );
}
