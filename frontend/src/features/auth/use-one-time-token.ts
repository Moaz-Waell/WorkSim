"use client";

import { useSyncExternalStore } from "react";

const never = () => () => {};
const read = () => new URLSearchParams(location.search).get("token") ?? "";

/** The token of a link from an email. It is never rendered and never kept in React. */
export const oneTimeToken = {
  read,
  /** Takes it out of the address and the history, once it has been used (R11). */
  drop: () => history.replaceState(null, "", location.pathname),
};

/** Whether the page was opened with a token; undefined while nobody can know. */
export function useHasToken(): boolean | undefined {
  return useSyncExternalStore<boolean | undefined>(
    never,
    () => read() !== "",
    () => undefined,
  );
}
