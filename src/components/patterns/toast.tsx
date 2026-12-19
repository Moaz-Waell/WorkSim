"use client";

import {
  CheckCircleIcon,
  InfoIcon,
  WarningIcon,
  XCircleIcon,
  XIcon,
  type Icon,
} from "@phosphor-icons/react";
import { usePathname } from "next/navigation";
import { Toaster as Sonner, toast as sonner } from "sonner";

import { IconButton } from "@/components/ui/button";
import { floatingStyles } from "@/components/ui/styles";
import { en } from "@/content/strings/en";
import { moment } from "@/design/motion";
import { z } from "@/design/z";
import {
  useRecentMessages,
  type MessageKind,
} from "@/lib/messages/recent-messages";
import { cn } from "@/lib/utils";

const MAX_VISIBLE = 3;

interface KindStyle {
  icon: Icon;
  ink: string;
  /** "alert" interrupts a screen reader; "status" waits for a pause. */
  role: "status" | "alert";
  life: number;
}

/** What still needs attention stays until it is dismissed; the rest goes after 5 s. */
const KINDS: Record<MessageKind, KindStyle> = {
  success: {
    icon: CheckCircleIcon,
    ink: "text-success",
    role: "status",
    life: moment.toastLife,
  },
  info: {
    icon: InfoIcon,
    ink: "text-primary",
    role: "status",
    life: moment.toastLife,
  },
  warning: {
    icon: WarningIcon,
    ink: "text-warning",
    role: "status",
    life: Infinity,
  },
  error: {
    icon: XCircleIcon,
    ink: "text-danger",
    role: "alert",
    life: Infinity,
  },
};

interface ToastCardProps {
  kind: MessageKind;
  text: string;
  onDismiss: () => void;
}

/** The look of one toast. Features call `toast` instead. */
export function ToastCard({ kind, text, onDismiss }: ToastCardProps) {
  const { icon: KindIcon, ink, role } = KINDS[kind];
  return (
    <div
      className={cn(floatingStyles, "flex w-full items-start gap-2.5 p-2 pl-3")}
    >
      <KindIcon size={20} aria-hidden className={cn("mt-1.5 shrink-0", ink)} />
      <div role={role} className="type-body min-w-0 flex-1 py-1.5">
        <span className="sr-only">{en[`toast.${kind}`]}: </span>
        {text}
      </div>
      <IconButton
        label={en["action.dismiss"]}
        icon={<XIcon />}
        onClick={onDismiss}
      />
    </div>
  );
}

function show(kind: MessageKind, text: string): void {
  useRecentMessages.getState().add(kind, text);
  sonner.custom(
    (id) => (
      <ToastCard kind={kind} text={text} onDismiss={() => sonner.dismiss(id)} />
    ),
    { duration: KINDS[kind].life },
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

/** On the workspace the right side belongs to the chat composer (UI-57). */
export const toastPosition = (pathname: string) =>
  /^\/w(?:\/|$)/.test(pathname) ? "bottom-left" : "bottom-right";

/** Each toast has its own live role, so the region around them stays silent. */
const silence = (region: HTMLElement | null) =>
  region?.setAttribute("aria-live", "off");

/** Once in the root layout. */
export function Toaster() {
  return (
    <Sonner
      ref={silence}
      position={toastPosition(usePathname())}
      visibleToasts={MAX_VISIBLE}
      expand
      gap={8}
      offset={16}
      mobileOffset={16}
      containerAriaLabel={en["toast.region"]}
      toastOptions={{ className: "w-full rounded-md" }}
      // A modal switches off pointer events on the page; toasts above it stay usable.
      style={{ zIndex: z.toast, pointerEvents: "auto" }}
    />
  );
}
