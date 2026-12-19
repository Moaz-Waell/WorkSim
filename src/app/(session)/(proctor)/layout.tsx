import type { ReactNode } from "react";

import { AppShell } from "@/features/shell/app-shell";

export default function ProctorLayout({ children }: { children: ReactNode }) {
  return <AppShell allow={["proctor"]}>{children}</AppShell>;
}
