"use client";

import { Button } from "@/components/ui/button";
import { en } from "@/content/strings/en";
import { errors } from "@/content/strings/errors";
import { format } from "@/content/strings/format";
import { FormMessage } from "@/features/auth/form-message";
import { useResendLink } from "@/features/auth/resend-button";
import type { ApiError } from "@/lib/api/contracts";
import { useMe } from "@/lib/api/query/use-me";

function textOf({ code, rule, status, reference }: ApiError): string {
  if (code === "EnrollmentLimit") {
    // The rule that was hit (UC-10 A3). The two names are provisional (G-UI-4).
    if (rule === "one_per_simulation" || rule === "max_two_active") {
      return en[`enroll.error.${rule}`];
    }
  }
  return status >= 500 && reference
    ? `${errors[code]} ${format(en["error.reference"], { id: reference })}`
    : errors[code];
}

/** UC-10 A2: the way on is a new link, with the same cooldown as in the banner. */
function ResendLink() {
  const { data: me } = useMe();
  const { label, ...resend } = useResendLink(me?.id);
  return (
    <div>
      <Button variant="secondary" {...resend}>
        {label}
      </Button>
    </div>
  );
}

/** Why the enrollment was refused. The dialog stays open around it (R8). */
export function EnrollError({ error }: { error: ApiError }) {
  return (
    <div className="grid gap-3">
      <FormMessage>{textOf(error)}</FormMessage>
      {error.code === "EmailNotVerified" && <ResendLink />}
    </div>
  );
}
