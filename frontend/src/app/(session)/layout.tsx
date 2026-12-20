import type { ReactNode } from "react";

import { AppProviders } from "@/features/shell/app-providers";

/** One set of providers for sign-in and everything behind it, so a toast survives the way. */
export default function SessionLayout({ children }: { children: ReactNode }) {
  return <AppProviders>{children}</AppProviders>;
}
