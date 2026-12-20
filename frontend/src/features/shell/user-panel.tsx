"use client";

import { GearSixIcon } from "@phosphor-icons/react/dist/ssr/GearSix";
import { SignOutIcon } from "@phosphor-icons/react/dist/ssr/SignOut";
import { UserIcon } from "@phosphor-icons/react/dist/ssr/User";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { toast } from "@/components/patterns/toast";
import { en } from "@/content/strings/en";
import { errors } from "@/content/strings/errors";
import { endsSession } from "@/lib/api/query/session-errors";
import { useLogout, useMe } from "@/lib/api/query/use-me";

import type { PanelProps } from "./popover-button";

const ROW =
  "flex h-10 w-full items-center gap-3 rounded-sm px-3 text-left hover:bg-surface-sunken focus-visible:-outline-offset-2 active:bg-primary-soft";

/** Who is signed in, and the way to the profile, the settings and out. */
export default function UserPanel({ close }: PanelProps) {
  const { data: me } = useMe();
  const router = useRouter();
  const { isPending, mutate } = useLogout();

  const signOut = () =>
    mutate(undefined, {
      // The sign-in page forgets the user; until then the shell stays as it is.
      onSuccess: () => router.replace("/sign-in"),
      onError: (error) => {
        // M-14 says it already.
        if (!endsSession(error)) toast.error(errors[error.code]);
      },
    });

  return (
    <>
      <div className="border-b border-line px-4 py-3">
        <p className="type-heading-sm break-words">{me?.fullName}</p>
        <p className="break-words text-ink-muted">{me?.email}</p>
      </div>
      <ul className="p-1">
        <li>
          <Link
            href="/settings/profile"
            tabIndex={0}
            onClick={close}
            className={ROW}
          >
            <UserIcon size={20} aria-hidden className="text-ink-muted" />
            {en["user.profile"]}
          </Link>
        </li>
        <li>
          <Link href="/settings" tabIndex={0} onClick={close} className={ROW}>
            <GearSixIcon size={20} aria-hidden className="text-ink-muted" />
            {en["user.settings"]}
          </Link>
        </li>
      </ul>
      <div className="border-t border-line p-1">
        <button
          type="button"
          aria-disabled={isPending}
          onClick={isPending ? undefined : signOut}
          className={ROW}
        >
          <SignOutIcon size={20} aria-hidden className="text-ink-muted" />
          {en["action.signOut"]}
        </button>
      </div>
    </>
  );
}
