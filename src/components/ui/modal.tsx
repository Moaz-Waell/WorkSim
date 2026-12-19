"use client";

import { XIcon } from "@phosphor-icons/react/dist/ssr/X";
import { Dialog as Radix } from "radix-ui";
import {
  useRef,
  type ComponentProps,
  type ReactNode,
  type RefObject,
} from "react";

import { en } from "@/content/strings/en";
import { cn } from "@/lib/utils";

import { IconButton } from "./button";
import { LayerProvider } from "./layer";
import { overlayMotion } from "./styles";

/** The layout that dialogs and sheets share. Not used directly by features. */
export function ModalFrame({
  title,
  children,
  footer,
}: {
  title: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <>
      <div className="border-b border-line-strong py-3 pr-14 pl-6">{title}</div>
      <div className="grid min-h-0 flex-1 content-start gap-4 overflow-y-auto overscroll-contain px-6 py-5">
        {children}
      </div>
      {footer && (
        <div className="flex flex-wrap justify-end gap-2 border-t border-line px-6 py-4">
          {footer}
        </div>
      )}
    </>
  );
}

export const modalTitleStyles = "type-heading-lg break-words";

export interface ModalContentProps {
  title: string;
  /** Replaces the plain title, for example with a TitleBlock around it. */
  header?: (title: ReactNode) => ReactNode;
  description?: string;
  /** What happens if the user goes on, in one bold sentence. */
  consequence?: string;
  children?: ReactNode;
  footer?: ReactNode;
  /** While a task runs, Escape, the close button and the backdrop do nothing. */
  busy?: boolean;
  /** False when the only way on is an action inside: no close button, no Escape. */
  dismissible?: boolean;
  /** Gets the focus on opening, instead of the first control. */
  initialFocus?: RefObject<HTMLElement | null>;
}

interface ModalProps extends ModalContentProps {
  layer: number;
  role?: "dialog" | "alertdialog";
  /** Whether a press on the backdrop closes it. */
  closeOnBackdrop: boolean;
  className: string;
}

export function Modal({
  title,
  header = (heading) => heading,
  description,
  consequence,
  children,
  footer,
  busy = false,
  dismissible = true,
  initialFocus,
  layer,
  role = "dialog",
  closeOnBackdrop,
  className,
}: ModalProps) {
  const openedFrom = useRef<Element | null>(null);
  const keepOpenWhen =
    (condition: boolean) => (event: { preventDefault(): void }) => {
      if (condition) event.preventDefault();
    };
  // Radix links a description by itself, and warns when there is none.
  const content: ComponentProps<typeof Radix.Content> =
    description || consequence ? {} : { "aria-describedby": undefined };

  return (
    <Radix.Portal>
      <Radix.Overlay
        style={{ zIndex: layer }}
        className={cn("fixed inset-0 bg-backdrop", overlayMotion.backdrop)}
      />
      <Radix.Content
        {...content}
        role={role}
        aria-busy={busy || undefined}
        onOpenAutoFocus={(event) => {
          openedFrom.current = document.activeElement;
          if (!initialFocus?.current) return;
          event.preventDefault();
          initialFocus.current.focus();
        }}
        // Radix returns focus to its own trigger only. This also covers a dialog that is
        // opened from code.
        onCloseAutoFocus={(event) => {
          const origin = openedFrom.current;
          // Safari does not focus a clicked button; Radix then finds the trigger itself.
          if (!(origin instanceof HTMLElement) || origin === document.body)
            return;
          event.preventDefault();
          origin.focus();
        }}
        onEscapeKeyDown={keepOpenWhen(busy || !dismissible)}
        onInteractOutside={(event) => {
          // Dismissing a toast is not a press on the backdrop.
          const onToast =
            event.target instanceof Element &&
            event.target.closest("[data-sonner-toaster]");
          keepOpenWhen(
            busy || !dismissible || !closeOnBackdrop || Boolean(onToast),
          )(event);
        }}
        style={{ zIndex: layer }}
        className={cn(
          "fixed flex flex-col bg-surface-raised text-ink shadow-elev-3",
          className,
        )}
      >
        <LayerProvider layer={layer}>
          <ModalFrame
            title={header(
              <Radix.Title className={modalTitleStyles}>{title}</Radix.Title>,
            )}
            footer={footer}
          >
            {(description || consequence) && (
              <Radix.Description asChild>
                <div className="grid gap-2">
                  {consequence && (
                    <p className="type-body-strong">{consequence}</p>
                  )}
                  {description && <p>{description}</p>}
                </div>
              </Radix.Description>
            )}
            {children}
          </ModalFrame>
          {/* Last in the DOM, so that focus starts on the content. */}
          {dismissible && (
            <div className="absolute top-2.5 right-4">
              <Radix.Close asChild>
                <IconButton
                  label={en["action.close"]}
                  icon={<XIcon />}
                  disabled={busy}
                />
              </Radix.Close>
            </div>
          )}
        </LayerProvider>
      </Radix.Content>
    </Radix.Portal>
  );
}
