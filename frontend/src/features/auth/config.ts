import type { IdpProvider } from "@/lib/api/contracts";
import type { StringKey } from "@/content/strings/en";

/** LinkedIn sign-in is a Could (FR-08). Turn it on when the server offers it. */
const LINKEDIN_ENABLED: boolean = false;

/** The providers on the sign-in page, in this order. */
export const PROVIDERS: { id: IdpProvider; label: StringKey }[] = [
  { id: "google", label: "auth.google" },
  ...(LINKEDIN_ENABLED
    ? [{ id: "linkedin", label: "auth.linkedin" } as const]
    : []),
];
