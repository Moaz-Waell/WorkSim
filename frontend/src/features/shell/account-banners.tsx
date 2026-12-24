"use client";

import { BannerStack } from "@/components/patterns/banner";
import { en } from "@/content/strings/en";
import { useResendLink } from "@/features/auth/resend-button";
import { useMe } from "@/lib/api/query/use-me";

/**
 * What is true about the account on every page of a learner (UI-13). The stack stays mounted
 * without a banner: its live region announces only what comes later.
 */
export function AccountBanners() {
  const { data: me } = useMe();
  const resend = useResendLink(me?.id);
  const unverified = me?.role === "learner" && !me.emailVerified;
  return (
    <BannerStack
      active={
        unverified
          ? {
              unverifiedEmail: {
                message: en["banner.unverifiedEmail"],
                action: resend,
              },
            }
          : {}
      }
    />
  );
}
