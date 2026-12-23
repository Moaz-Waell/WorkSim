"use client";

import { useRouter } from "next/navigation";

import { toast } from "@/components/patterns/toast";
import { Button } from "@/components/ui/button";
import { en } from "@/content/strings/en";
import { errors } from "@/content/strings/errors";
import { endsSession } from "@/lib/api/query/session-errors";
import { useLogout } from "@/lib/api/query/use-me";

import { useHydrated } from "./use-hydrated";

/** The only way on from S-73. It works without a session too: sign-in was refused then. */
export function SuspendedSignOut() {
  const router = useRouter();
  const hydrated = useHydrated();
  const { isPending, mutate } = useLogout();
  return (
    <Button
      size="lg"
      disabled={!hydrated}
      loading={isPending}
      onClick={() =>
        mutate(undefined, {
          onSuccess: () => router.replace("/sign-in"),
          onError: (error) => {
            if (!endsSession(error)) toast.error(errors[error.code]);
          },
        })
      }
    >
      {en["action.signOut"]}
    </Button>
  );
}
