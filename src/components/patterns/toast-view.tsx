"use client";

import { XIcon } from "@phosphor-icons/react/dist/ssr/X";
import { usePathname } from "next/navigation";
import { Toaster as Sonner, toast as sonner } from "sonner";

import { IconButton } from "@/components/ui/button";
import { floatingStyles } from "@/components/ui/styles";
import { en } from "@/content/strings/en";
import { moment } from "@/design/motion";
import { z } from "@/design/z";
import type { MessageKind } from "@/lib/messages/recent-messages";
import { cn } from "@/lib/utils";

import { MESSAGE_KINDS } from "./message-kinds";

const MAX_VISIBLE = 3;

interface Behaviour {
  /** "alert" interrupts a screen reader; "status" waits for a pause. */
  role: "status" | "alert";
  life: number;
}

/** What still needs attention stays until it is dismissed; the rest goes after 5 s. */
const BEHAVIOUR: Record<MessageKind, Behaviour> = {
  success: { role: "status", life: moment.toastLife },
  info: { role: "status", life: moment.toastLife },
  warning: { role: "status", life: Infinity },
  error: { role: "alert", life: Infinity },
};

interface ToastCardProps {
  kind: MessageKind;
  text: string;
  onDismiss: () => void;
}

/** The look of one toast. Features call `toast` instead. */
export function ToastCard({ kind, text, onDismiss }: ToastCardProps) {
  const { icon: KindIcon, ink } = MESSAGE_KINDS[kind];
  const { role } = BEHAVIOUR[kind];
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

/** Puts a toast on the screen. Only `toast` calls it. */
export function showToast(kind: MessageKind, text: string): void {
  sonner.custom(
    (id) => (
      <ToastCard kind={kind} text={text} onDismiss={() => sonner.dismiss(id)} />
    ),
    { duration: BEHAVIOUR[kind].life },
  );
}

/** On the workspace the right side belongs to the chat composer (UI-57). */
export const toastPosition = (pathname: string) =>
  /^\/w(?:\/|$)/.test(pathname) ? "bottom-left" : "bottom-right";

/** Each toast has its own live role, so the region around them stays silent. */
const silence = (region: HTMLElement | null) =>
  region?.setAttribute("aria-live", "off");

/** The region that holds the toasts. `Toaster` loads it with the first one. */
export default function ToastView() {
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
