import { CheckCircleIcon } from "@phosphor-icons/react/dist/ssr/CheckCircle";
import { InfoIcon } from "@phosphor-icons/react/dist/ssr/Info";
import { WarningIcon } from "@phosphor-icons/react/dist/ssr/Warning";
import { XCircleIcon } from "@phosphor-icons/react/dist/ssr/XCircle";
import type { Icon } from "@phosphor-icons/react";

import type { MessageKind } from "@/lib/messages/recent-messages";

/** Icon and colour of a message, in its toast and in Recent messages. */
export const MESSAGE_KINDS: Record<MessageKind, { icon: Icon; ink: string }> = {
  success: { icon: CheckCircleIcon, ink: "text-success" },
  info: { icon: InfoIcon, ink: "text-primary" },
  warning: { icon: WarningIcon, ink: "text-warning" },
  error: { icon: XCircleIcon, ink: "text-danger" },
};
