"use client";

import { lazy, Suspense } from "react";

import {
  useRecentMessages,
  type MessageKind,
} from "@/lib/messages/recent-messages";

const loadView = () => import("./toast-view");
const ToastView = lazy(loadView);

function show(kind: MessageKind, text: string): void {
  useRecentMessages.getState().add(kind, text);
  // Offline before the first toast: the text is still in Recent messages.
  loadView().then(
    (view) => view.showToast(kind, text),
    () => {},
  );
}

/**
 * Short feedback on an action (UI-57). Every toast is also kept in Recent messages.
 * Write errors and warnings as "{What happened}. {What to do}." (§2.10).
 */
export const toast = {
  success: (text: string) => show("success", text),
  error: (text: string) => show("error", text),
  info: (text: string) => show("info", text),
  warning: (text: string) => show("warning", text),
};

/** Once per page. The code behind it loads with the first toast. */
export function Toaster() {
  const needed = useRecentMessages(({ messages }) => messages.length > 0);
  return (
    needed && (
      <Suspense fallback={null}>
        <ToastView />
      </Suspense>
    )
  );
}
