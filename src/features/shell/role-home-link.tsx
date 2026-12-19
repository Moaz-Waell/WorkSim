"use client";

import { en } from "@/content/strings/en";
import { useMe } from "@/lib/api/query/use-me";
import { ROLE_HOME } from "@/lib/session/roles";

import { SystemLink } from "./system-message";

/** The way out of S-74: the start page of the role, or the landing page for a visitor. */
export function RoleHomeLink() {
  const { data: me, isPending } = useMe();
  if (isPending) return null;
  const label =
    me?.role === "proctor"
      ? "action.goToProctorPortal"
      : "action.goToDashboard";
  return (
    <SystemLink href={me ? ROLE_HOME[me.role] : "/"} variant="primary">
      {en[me ? label : "action.goHome"]}
    </SystemLink>
  );
}
