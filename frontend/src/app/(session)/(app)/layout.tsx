import type { ReactNode } from "react";

import { AppShell } from "@/features/shell/app-shell";

export default function LearnerLayout({ children }: { children: ReactNode }) {
  return <AppShell allow={["learner"]}>{children}</AppShell>;
}
